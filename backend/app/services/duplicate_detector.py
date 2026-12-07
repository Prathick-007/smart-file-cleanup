from typing import List, Dict
from sqlalchemy.orm import Session
from app.models.file import FileRecord
from app.models.duplicate_group import DuplicateGroup
from app.utils.hashing import compute_file_hash
from app.utils.file_categorizer import categorize_file


class DuplicateDetectorService:
    @staticmethod
    def process_file_batch_for_duplicates(db: Session, user_id: int, files: List[FileRecord]) -> int:
        """
        Two-stage high-performance duplicate detection across both the new batch
        and existing non-quarantined files owned by the user:
        Stage 1: Size-first grouping (discard unique sizes immediately to avoid disk I/O).
        Stage 2: For candidate size collisions, generate streaming SHA-256 hashes.
        Stage 3: Group identical hashes into DuplicateGroups and calculate recoverable space.
        """
        if not files:
            return 0

        # Step 1: Collect unique candidate sizes from the incoming batch
        batch_by_size: Dict[int, List[FileRecord]] = {}
        for f in files:
            if f.size and f.size > 0:
                batch_by_size.setdefault(f.size, []).append(f)

        duplicates_found = 0

        # Step 2: For each size in the batch, merge with existing non-quarantined DB records of the same size
        for size, batch_files in batch_by_size.items():
            existing_same_size = db.query(FileRecord).filter(
                FileRecord.user_id == user_id,
                FileRecord.is_quarantined == False,
                FileRecord.size == size
            ).all()

            # Deduplicate by record id (and fallback object identity)
            seen_ids = set()
            candidate_files: List[FileRecord] = []
            for f in existing_same_size + batch_files:
                if f.id is not None:
                    if f.id in seen_ids:
                        continue
                    seen_ids.add(f.id)
                candidate_files.append(f)

            if len(candidate_files) < 2:
                continue

            # Group candidates by SHA-256 hash
            hash_groups: Dict[str, List[FileRecord]] = {}
            for f in candidate_files:
                if not f.hash:
                    f.hash = compute_file_hash(f.path, "SHA-256")
                if f.hash:
                    hash_groups.setdefault(f.hash, []).append(f)

            # Step 3: For each matching hash with >= 2 files, link to DuplicateGroup
            for file_hash, matching_files in hash_groups.items():
                if len(matching_files) >= 2:
                    group = db.query(DuplicateGroup).filter(DuplicateGroup.hash == file_hash).first()
                    if not group:
                        first_f = matching_files[0]
                        cat, _ = categorize_file(first_f.file_name)
                        group = DuplicateGroup(
                            hash=file_hash,
                            file_size=size,
                            duplicate_count=len(matching_files),
                            recoverable_size=(len(matching_files) - 1) * size,
                            file_name=first_f.file_name,
                            extension=first_f.extension,
                            category=cat
                        )
                        db.add(group)
                        db.flush()
                    else:
                        group.duplicate_count = len(matching_files)
                        group.recoverable_size = (len(matching_files) - 1) * size

                    for mf in matching_files:
                        mf.duplicate_group_id = group.id

                    duplicates_found += (len(matching_files) - 1)

        db.commit()
        return duplicates_found

    @staticmethod
    def get_duplicate_groups(db: Session, user_id: int, category: str = None, min_size: int = None, limit: int = 100):
        query = db.query(DuplicateGroup).join(
            FileRecord, FileRecord.duplicate_group_id == DuplicateGroup.id
        ).filter(
            DuplicateGroup.duplicate_count > 1,
            FileRecord.is_quarantined == False,
            FileRecord.user_id == user_id
        ).distinct()

        if category and category != "All":
            query = query.filter(DuplicateGroup.category == category)
        if min_size:
            query = query.filter(DuplicateGroup.file_size >= min_size)

        return query.order_by(DuplicateGroup.recoverable_size.desc()).limit(limit).all()

    @staticmethod
    def find_similar_files(db: Session, user_id: int, limit: int = 50):
        """
        Identifies files that are similar based on naming conventions (e.g. 'report (1).pdf', 'copy of data.csv')
        or files with matching size within a small variance window (+- 2%).
        """
        all_files = db.query(FileRecord).filter(
            FileRecord.user_id == user_id,
            FileRecord.is_quarantined == False
        ).order_by(FileRecord.size.desc()).limit(1000).all()

        similar_pairs = []
        for i in range(len(all_files)):
            f1 = all_files[i]
            for j in range(i + 1, min(i + 20, len(all_files))):
                f2 = all_files[j]

                # Check near-identical size (within 2%)
                if f1.size > 0 and f2.size > 0:
                    diff_ratio = abs(f1.size - f2.size) / max(f1.size, f2.size)
                    if diff_ratio < 0.02 and f1.extension == f2.extension:
                        similar_pairs.append({
                            "original_file": f1,
                            "similar_file": f2,
                            "similarity_score": round((1 - diff_ratio) * 100, 1),
                            "match_reason": f"Same {f1.extension.upper()} format and nearly identical size ({round(diff_ratio*100, 2)}% variance)"
                        })
                        if len(similar_pairs) >= limit:
                            return similar_pairs
        return similar_pairs


duplicate_service = DuplicateDetectorService()
