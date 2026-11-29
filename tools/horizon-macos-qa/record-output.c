// Capture only the output we route to the disposable CI virtual device.
#include <AudioToolbox/AudioToolbox.h>
#include <CoreAudio/CoreAudio.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <time.h>

static volatile sig_atomic_t stopped;
static void stopping(int value) { (void)value; stopped = 1; }

static void check(OSStatus status, const char *operation) {
    if (status) {
        fprintf(stderr, "%s failed (%d)\n", operation, (int)status);
        exit(2);
    }
}

static void capture(void *ctx, AudioQueueRef queue, AudioQueueBufferRef buffer,
                    const AudioTimeStamp *start, UInt32 packets,
                    const AudioStreamPacketDescription *descriptions) {
    (void)packets; (void)descriptions; (void)start;
    static int started;
    if (!started && buffer->mAudioDataByteSize) {
        struct timespec ts;
        clock_gettime(CLOCK_REALTIME, &ts);
        fprintf(stderr, "firstBufferUnixMs=%lld\n", (long long)ts.tv_sec * 1000 + ts.tv_nsec / 1000000);
        started = 1;
    }
    fwrite(buffer->mAudioData, 1, buffer->mAudioDataByteSize, (FILE *)ctx);
    if (!stopped) AudioQueueEnqueueBuffer(queue, buffer, 0, NULL);
}

int main(void) {
    signal(SIGTERM, stopping);
    signal(SIGINT, stopping);
    AudioObjectPropertyAddress prop = {kAudioHardwarePropertyDevices,
        kAudioObjectPropertyScopeGlobal, kAudioObjectPropertyElementMain};
    UInt32 size = 0;
    check(AudioObjectGetPropertyDataSize(kAudioObjectSystemObject, &prop, 0, NULL, &size), "list size");
    AudioDeviceID *devices = calloc(1, size);
    check(AudioObjectGetPropertyData(kAudioObjectSystemObject, &prop, 0, NULL, &size, devices), "list");
    UInt32 count = size / sizeof(AudioDeviceID);
    AudioDeviceID target = kAudioObjectUnknown;
    CFStringRef uid = NULL;
    for (UInt32 n = 0; n < count; n++) {
        prop.mSelector = kAudioDevicePropertyDeviceUID;
        size = sizeof(uid);
        CFStringRef value = NULL;
        if (!AudioObjectGetPropertyData(devices[n], &prop, 0, NULL, &size, &value) && value) {
            if (CFStringCompare(value, CFSTR("BlackHole2ch_UID"), 0) == kCFCompareEqualTo) {
                target = devices[n]; uid = value; break;
            }
            CFRelease(value);
        }
    }
    free(devices);
    if (!uid) { fprintf(stderr, "BlackHole2ch_UID unavailable\n"); return 3; }
    prop.mSelector = kAudioHardwarePropertyDefaultOutputDevice;
    size = sizeof(AudioDeviceID);
    AudioDeviceID previous = kAudioObjectUnknown;
    AudioObjectGetPropertyData(kAudioObjectSystemObject, &prop, 0, NULL, &size, &previous);
    check(AudioObjectSetPropertyData(kAudioObjectSystemObject, &prop, 0, NULL, sizeof(target), &target), "route output");
    fprintf(stderr, "defaultOutput=%u previous=%u\n", target, previous);
    AudioStreamBasicDescription fmt = {.mSampleRate=48000, .mFormatID=kAudioFormatLinearPCM,
        .mFormatFlags=kAudioFormatFlagIsSignedInteger|kAudioFormatFlagIsPacked,
        .mBytesPerPacket=4, .mFramesPerPacket=1, .mBytesPerFrame=4,
        .mChannelsPerFrame=2, .mBitsPerChannel=16};
    FILE *raw = fopen("coreaudio.s16le", "wb");
    if (!raw) { perror("fopen"); return 4; }
    AudioQueueRef queue = NULL;
    check(AudioQueueNewInput(&fmt, capture, raw, NULL, NULL, 0, &queue), "AudioQueueNewInput");
    check(AudioQueueSetProperty(queue, kAudioQueueProperty_CurrentDevice, &uid, sizeof(uid)), "bind BlackHole input");
    for (int n = 0; n < 4; n++) {
        AudioQueueBufferRef buffer;
        check(AudioQueueAllocateBuffer(queue, 4096, &buffer), "allocate");
        check(AudioQueueEnqueueBuffer(queue, buffer, 0, NULL), "enqueue");
    }
    check(AudioQueueStart(queue, NULL), "start virtual capture");
    fprintf(stderr, "captureStarted\n");
    while (!stopped) usleep(50000);
    AudioQueueStop(queue, true);
    AudioQueueDispose(queue, true);
    fclose(raw);
    if (previous != kAudioObjectUnknown)
        AudioObjectSetPropertyData(kAudioObjectSystemObject, &prop, 0, NULL, sizeof(previous), &previous);
    CFRelease(uid);
    return 0;
}
