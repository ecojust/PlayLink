#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import <objc/runtime.h>

static NSString *root(void) { return NSProcessInfo.processInfo.environment[@"PURETV_FULLSCREEN_QA"]; }
static NSString *path(NSString *name) { return [root() stringByAppendingPathComponent:name]; }
static void save(NSString *name, id body) {
    NSData *bytes = [NSJSONSerialization dataWithJSONObject:body options:0 error:nil];
    if (bytes) [bytes writeToFile:path(name) atomically:YES];
}
static NSPoint pointForPage(WKWebView *view, double x, double y) {
    NSRect visible = NSIntersectionRect(view.bounds,[view convertRect:view.window.contentLayoutRect fromView:nil]);
    return NSMakePoint(NSMinX(visible)+x, view.isFlipped ? NSMinY(visible)+y : NSMaxY(visible)-y);
}
static void movePointer(WKWebView *view, double x, double y) {
    NSPoint p = pointForPage(view,x,y);
    NSPoint win = [view convertPoint:p toView:nil];
    NSPoint screen = [view.window convertPointToScreen:win];
    CGWarpMouseCursorPosition(CGPointMake(screen.x,NSMaxY([NSScreen screens].firstObject.frame)-screen.y));
    NSEvent *move = [NSEvent mouseEventWithType:NSEventTypeMouseMoved location:win modifierFlags:0
        timestamp:NSProcessInfo.processInfo.systemUptime windowNumber:view.window.windowNumber
        context:nil eventNumber:0 clickCount:0 pressure:0];
    [NSApp sendEvent:move];
}
@interface WKWebView (ManagerQA) @end
@implementation WKWebView (ManagerQA)
+ (void)load {
    if (root()) method_exchangeImplementations(class_getInstanceMethod(self,@selector(initWithFrame:configuration:)),
        class_getInstanceMethod(self,@selector(qa_initWithFrame:configuration:)));
}
- (instancetype)qa_initWithFrame:(CGRect)frame configuration:(WKWebViewConfiguration *)configuration {
    NSString *script = [NSString stringWithContentsOfFile:path(@"probe.js") encoding:NSUTF8StringEncoding error:nil];
    [configuration.userContentController addUserScript:[[WKUserScript alloc] initWithSource:script
        injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:NO]];
    WKWebView *view = [self qa_initWithFrame:frame configuration:configuration];
    NSMutableArray *nativeEvents=[NSMutableArray array];
    NSMutableArray *clicks=[NSMutableArray array];
    __block BOOL observing=NO;
    [NSTimer scheduledTimerWithTimeInterval:.2 repeats:YES block:^(NSTimer *timer){
        NSWindow *w = view.window;
        if (!w) return;
        if (!observing) {
            observing=YES;
            for (NSString *kind in @[NSWindowWillEnterFullScreenNotification,NSWindowDidEnterFullScreenNotification,
                NSWindowWillExitFullScreenNotification,NSWindowDidExitFullScreenNotification,NSWindowDidResizeNotification]) {
                [NSNotificationCenter.defaultCenter addObserverForName:kind object:w queue:NSOperationQueue.mainQueue
                    usingBlock:^(NSNotification *note){
                        [nativeEvents addObject:@{@"type":note.name,@"wall":@(NSDate.date.timeIntervalSince1970*1000),
                            @"full":@((w.styleMask&NSWindowStyleMaskFullScreen)!=0),@"rect":NSStringFromRect(w.frame)}];
                        if(nativeEvents.count>350)[nativeEvents removeObjectAtIndex:0];
                    }];
            }
        }
        NSData *cmd = [NSData dataWithContentsOfFile:path(@"command.json")];
        if (cmd) {
            NSDictionary *c = [NSJSONSerialization JSONObjectWithData:cmd options:0 error:nil];
            [NSFileManager.defaultManager removeItemAtPath:path(@"command.json") error:nil];
            NSString *op=c[@"op"];
            if ([op isEqual:@"front"]) { [NSApp activateIgnoringOtherApps:YES]; [w makeKeyAndOrderFront:nil]; }
            if ([op isEqual:@"fullscreen"]) [w toggleFullScreen:nil];
            if ([op isEqual:@"move"]) movePointer(view,[c[@"x"] doubleValue],[c[@"y"] doubleValue]);
            if ([op isEqual:@"click"] || [op isEqual:@"systemClick"]) {
                double x=[c[@"x"] doubleValue], y=[c[@"y"] doubleValue];
                movePointer(view,x,y);
                NSPoint local=pointForPage(view,x,y);
                NSPoint loc=[view convertPoint:local toView:nil];
                NSPoint screen=[w convertPointToScreen:loc];
                CGPoint global=CGPointMake(screen.x,NSMaxY([NSScreen screens].firstObject.frame)-screen.y);
                [clicks addObject:@{@"op":op,@"x":@(x),@"y":@(y),@"key":@(w.isKeyWindow),@"app":@(NSApp.isActive),
                    @"nativeLocal":NSStringFromPoint(local),@"win":NSStringFromPoint(loc),@"screen":NSStringFromPoint(screen),
                    @"windowAtPoint":@([NSWindow windowNumberAtPoint:screen belowWindowWithWindowNumber:0]),
                    @"hit":NSStringFromClass([[view hitTest:local] class])?:@"none",@"wall":@(NSDate.date.timeIntervalSince1970*1000)}];
                if ([op isEqual:@"systemClick"] && CGPreflightPostEventAccess()) {
                    for(NSNumber *kind in @[@(kCGEventLeftMouseDown),@(kCGEventLeftMouseUp)]){
                        CGEventRef event=CGEventCreateMouseEvent(NULL,kind.integerValue,global,kCGMouseButtonLeft);
                        CGEventPost(kCGHIDEventTap,event); CFRelease(event);
                    }
                } else
                for (NSNumber *type in @[@(NSEventTypeLeftMouseDown),@(NSEventTypeLeftMouseUp)]) {
                    NSEvent *click=[NSEvent mouseEventWithType:type.integerValue location:loc modifierFlags:0
                        timestamp:NSProcessInfo.processInfo.systemUptime windowNumber:w.windowNumber
                        context:nil eventNumber:0 clickCount:1 pressure:1];
                    [NSApp sendEvent:click];
                }
            }
            if ([op isEqual:@"escape"]) {
                for (NSNumber *type in @[@(NSEventTypeKeyDown),@(NSEventTypeKeyUp)]) {
                    NSEvent *event=[NSEvent keyEventWithType:type.integerValue location:NSZeroPoint modifierFlags:0
                     timestamp:NSProcessInfo.processInfo.systemUptime windowNumber:w.windowNumber context:nil
                     characters:@"\033" charactersIgnoringModifiers:@"\033" isARepeat:NO keyCode:53];
                    [NSApp sendEvent:event];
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
        [view evaluateJavaScript:@"window.puretvFullscreenQA?.state()" completionHandler:^(id page,NSError *err){
            if ([page isKindOfClass:NSDictionary.class]) {
                save(@"state.json",@{@"nativeFullscreen":@((w.styleMask&NSWindowStyleMaskFullScreen)!=0),
                    @"webviewBounds":NSStringFromRect(view.bounds),@"contentLayout":NSStringFromRect(w.contentLayoutRect),@"flipped":@(view.isFlipped),@"frontApp":NSWorkspace.sharedWorkspace.frontmostApplication.bundleIdentifier?:@"",@"appActive":@(NSApp.isActive),@"canSystemClick":@(CGPreflightPostEventAccess()),@"clicks":clicks,@"nativeEvents":nativeEvents,@"window":@(w.windowNumber),@"key":@(w.isKeyWindow),@"screen":NSStringFromRect(w.screen.frame),
                    @"windowFrame":NSStringFromRect(w.frame),@"page":page});
            }
        }];
    }];
    return view;
}
@end
