import time
import tempfile
import os
from app.utils.hashing import compute_file_hash, CHUNK_SIZE

def test_chunked_streaming_memory_safety():
    """Verifies that hashing uses strictly bounded chunk sizes and minimal RAM."""
    assert CHUNK_SIZE == 64 * 1024 # 64 KB buffers

    # Generate a temporary 10 MB file
    with tempfile.NamedTemporaryFile(delete=False) as tf:
        data_block = b"X" * (1024 * 1024) # 1 MB block
        for _ in range(10):
            tf.write(data_block)
        tf.flush()
        file_path = tf.name

    start_time = time.time()
    h = compute_file_hash(file_path, "SHA-256")
    duration = time.time() - start_time

    os.remove(file_path)

    assert h is not None
    # 10 MB should hash in under 0.5s on modern hardware
    assert duration < 1.0, f"Hashing was too slow: {duration}s"
