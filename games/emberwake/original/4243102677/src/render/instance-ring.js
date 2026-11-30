// A ring buffer of fixed-size instance records in one interleaved GPU buffer. Writers claim the
// next record with next(); the oldest record is overwritten when the ring is full. flush() uploads
// only what was written since the last flush.
import * as THREE from 'three';

export class InstanceRing {
  constructor(capacity, stride) {
    this.capacity = capacity;
    this.stride = stride;
    this.data = new Float32Array(capacity * stride);
    this.buffer = new THREE.InstancedInterleavedBuffer(this.data, stride).setUsage(THREE.DynamicDrawUsage);
    this.head = 0;
    this.first = 0; // first record written since the last flush
    this.pending = 0;
  }

  attribute(size, offset) {
    return new THREE.InterleavedBufferAttribute(this.buffer, size, offset);
  }

  // Offset into data of the record to fill.
  next() {
    if (this.pending === 0) this.first = this.head;
    this.pending = Math.min(this.pending + 1, this.capacity);
    const offset = this.head * this.stride;
    this.head = (this.head + 1) % this.capacity;
    return offset;
  }

  // One upload range, or two when the writes wrapped past the end.
  flush() {
    if (this.pending === 0) return;
    const { first, pending, capacity, stride, buffer } = this;
    const end = first + pending;
    if (end <= capacity) {
      buffer.addUpdateRange(first * stride, pending * stride);
    } else {
      buffer.addUpdateRange(first * stride, (capacity - first) * stride);
      buffer.addUpdateRange(0, (end - capacity) * stride);
    }
    buffer.needsUpdate = true;
    this.pending = 0;
  }
}
