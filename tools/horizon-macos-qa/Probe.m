#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import <objc/runtime.h>

static NSString *root(void) { return NSProcessInfo.processInfo.environment[@"PURETV_AUDIO_QA"]; }
static NSString *path(NSString *name) { return [root() stringByAppendingPathComponent:name]; }
static void save(NSString *name, id body) {
    NSData *bytes = [NSJSONSerialization dataWithJSONObject:body options:0 error:nil];
    if (bytes) [bytes writeToFile:path(name) atomically:YES];
}
static NSPoint pagePoint(WKWebView *view, double x, double y) {
    NSRect visible=NSIntersectionRect(view.bounds,[view convertRect:view.window.contentLayoutRect fromView:nil]);
    return NSMakePoint(NSMinX(visible)+x,view.isFlipped ? NSMinY(visible)+y : NSMaxY(visible)-y);
}
static void movePointer(WKWebView *view, double x, double y) {
    NSPoint p = pagePoint(view,x,y);
    NSPoint win = [view convertPoint:p toView:nil];
    NSPoint screen = [view.window convertPointToScreen:win];
    CGWarpMouseCursorPosition(CGPointMake(screen.x,NSMaxY([NSScreen screens].firstObject.frame)-screen.y));
    NSEvent *move = [NSEvent mouseEventWithType:NSEventTypeMouseMoved location:win modifierFlags:0
        timestamp:NSProcessInfo.processInfo.systemUptime windowNumber:view.window.windowNumber
        context:nil eventNumber:0 clickCount:0 pressure:0];
    [NSApp sendEvent:move];
}
@interface HorizonObserver : NSObject <WKScriptMessageHandler> @end
@implementation HorizonObserver
- (void)userContentController:(WKUserContentController *)host didReceiveScriptMessage:(WKScriptMessage *)message {
    id payload = message.body;
    if (![payload isKindOfClass:NSDictionary.class] || ![NSJSONSerialization isValidJSONObject:payload]) return;
    NSData *data = [NSJSONSerialization dataWithJSONObject:payload options:0 error:nil];
    NSString *file = [root() stringByAppendingPathComponent:@"trace.jsonl"];
    if (![[NSFileManager defaultManager] fileExistsAtPath:file]) [[NSData data] writeToFile:file atomically:NO];
    NSFileHandle *handle = [NSFileHandle fileHandleForWritingAtPath:file];
    [handle seekToEndOfFile]; [handle writeData:data]; [handle writeData:[@"\n" dataUsingEncoding:NSUTF8StringEncoding]]; [handle closeFile];
}
@end

@interface WKWebView (ManagerQA) @end
@implementation WKWebView (ManagerQA)
+ (void)load {
    if (root()) method_exchangeImplementations(class_getInstanceMethod(self,@selector(initWithFrame:configuration:)),
        class_getInstanceMethod(self,@selector(qa_initWithFrame:configuration:)));
}
- (instancetype)qa_initWithFrame:(CGRect)frame configuration:(WKWebViewConfiguration *)configuration {
    [configuration.userContentController addScriptMessageHandler:[HorizonObserver new] name:@"puretvAudioQA"];
    for(NSString *name in @[@"navigate.js",@"observe.js"]) {
        NSString *script=[NSString stringWithContentsOfFile:path(name) encoding:NSUTF8StringEncoding error:nil];
        [configuration.userContentController addUserScript:[[WKUserScript alloc] initWithSource:script injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:NO]];
    }
    WKWebView *view = [self qa_initWithFrame:frame configuration:configuration];
    [NSTimer scheduledTimerWithTimeInterval:.2 repeats:YES block:^(NSTimer *timer){
        NSWindow *w = view.window;
        if (!w) return;
        NSData *cmd = [NSData dataWithContentsOfFile:path(@"command.json")];
        if (cmd) {
            NSDictionary *c = [NSJSONSerialization JSONObjectWithData:cmd options:0 error:nil];
            [NSFileManager.defaultManager removeItemAtPath:path(@"command.json") error:nil];
            NSString *op=c[@"op"];
            if ([op isEqual:@"front"]) { [NSRunningApplication.currentApplication activateWithOptions:NSApplicationActivateIgnoringOtherApps]; [NSApp activateIgnoringOtherApps:YES]; [w makeKeyAndOrderFront:nil]; }
            if ([op isEqual:@"fullscreen"]) [w toggleFullScreen:nil];
            if ([op isEqual:@"move"]) movePointer(view,[c[@"x"] doubleValue],[c[@"y"] doubleValue]);
            if ([op isEqual:@"click"]) {
                double x=[c[@"x"] doubleValue], y=[c[@"y"] doubleValue];
                movePointer(view,x,y);
                NSPoint local=pagePoint(view,x,y);
                NSPoint loc=[view convertPoint:local toView:nil];
                for (NSNumber *type in @[@(NSEventTypeLeftMouseDown),@(NSEventTypeLeftMouseUp)]) {
                    NSEvent *click=[NSEvent mouseEventWithType:type.integerValue location:loc modifierFlags:0
                        timestamp:NSProcessInfo.processInfo.systemUptime windowNumber:w.windowNumber
                        context:nil eventNumber:0 clickCount:1 pressure:1];
                    [NSApp sendEvent:click];
                }
            }
            if ([op isEqual:@"js"]) [view evaluateJavaScript:c[@"js"] completionHandler:nil];
            if ([op isEqual:@"snapshot"]) {
                [view takeSnapshotWithConfiguration:nil completionHandler:^(NSImage *img,NSError *err){
                    if (!img) { NSLog(@"QA snapshot failed: %@",err);return; }
                    NSBitmapImageRep *bitmap=[NSBitmapImageRep imageRepWithData:img.TIFFRepresentation];
                    [[bitmap representationUsingType:NSBitmapImageFileTypePNG properties:@{}]
                        writeToFile:path([c[@"name"] stringByAppendingString:@"-webview.png"]) atomically:YES];
                }];
            }
        }
        [view evaluateJavaScript:@"window.audioQaShell?.()" completionHandler:^(id page,NSError *err){
            if ([page isKindOfClass:NSDictionary.class]) {
                save(@"state.json",@{@"nativeFullscreen":@((w.styleMask&NSWindowStyleMaskFullScreen)!=0),
                    @"window":@(w.windowNumber),@"key":@(w.isKeyWindow),@"appActive":@(NSApp.isActive),@"pid":@(NSProcessInfo.processInfo.processIdentifier),@"frontPid":@(NSWorkspace.sharedWorkspace.frontmostApplication.processIdentifier),@"screen":NSStringFromRect(w.screen.frame),
                    @"windowFrame":NSStringFromRect(w.frame),@"page":page});
            }
        }];
    }];
    return view;
}
@end
