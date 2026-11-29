#import <AppKit/AppKit.h>
#import <WebKit/WebKit.h>
#import <objc/runtime.h>

static NSString *folder(void) { return NSProcessInfo.processInfo.environment[@"PURETV_AUDIO_QA"]; }
@interface HorizonObserver : NSObject <WKScriptMessageHandler> @end
@implementation HorizonObserver
- (void)userContentController:(WKUserContentController *)host didReceiveScriptMessage:(WKScriptMessage *)message {
    id payload = message.body;
    if (![payload isKindOfClass:NSDictionary.class] || ![NSJSONSerialization isValidJSONObject:payload]) return;
    NSData *data = [NSJSONSerialization dataWithJSONObject:payload options:0 error:nil];
    NSString *file = [folder() stringByAppendingPathComponent:@"trace.jsonl"];
    if (![[NSFileManager defaultManager] fileExistsAtPath:file]) [[NSData data] writeToFile:file atomically:NO];
    NSFileHandle *handle = [NSFileHandle fileHandleForWritingAtPath:file];
    [handle seekToEndOfFile]; [handle writeData:data]; [handle writeData:[@"\n" dataUsingEncoding:NSUTF8StringEncoding]]; [handle closeFile];
}
@end
@interface WKWebView (HorizonQA) @end
@implementation WKWebView (HorizonQA)
+ (void)load {
    if (!folder()) return;
    NSLog(@"Horizon QA loaded in %@",NSProcessInfo.processInfo.processName);
    method_exchangeImplementations(class_getInstanceMethod(self,@selector(initWithFrame:configuration:)),class_getInstanceMethod(self,@selector(hqa_initWithFrame:configuration:)));
}
- (instancetype)hqa_initWithFrame:(CGRect)frame configuration:(WKWebViewConfiguration *)config {
    NSLog(@"Horizon QA observed WKWebView initialization");
    WKUserContentController *u=config.userContentController;
    [u addScriptMessageHandler:[HorizonObserver new] name:@"puretvAudioQA"];
    for (NSString *name in @[@"navigate.js",@"observe.js"]) {
        NSString *src=[NSString stringWithContentsOfFile:[folder() stringByAppendingPathComponent:name] encoding:NSUTF8StringEncoding error:nil];
        if (src) [u addUserScript:[[WKUserScript alloc] initWithSource:src injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:NO]];
    }
    WKWebView *view = [self hqa_initWithFrame:frame configuration:config];
    [NSTimer scheduledTimerWithTimeInterval:0.2 repeats:YES block:^(NSTimer *timer){
        NSString *cmd = [folder() stringByAppendingPathComponent:@"key"];
        if (![[NSFileManager defaultManager] fileExistsAtPath:cmd]) return;
        NSString *command = [NSString stringWithContentsOfFile:cmd encoding:NSUTF8StringEncoding error:nil];
        NSString *character = [command hasPrefix:@"W"] ? @"w" : @"4";
        NSArray *events = [command isEqual:@"Wdown"] ? @[@(NSEventTypeKeyDown)] :
                          [command isEqual:@"Wup"] ? @[@(NSEventTypeKeyUp)] : @[@(NSEventTypeKeyDown),@(NSEventTypeKeyUp)];
        [[NSFileManager defaultManager] removeItemAtPath:cmd error:nil];
        NSWindow *w = view.window;
        [NSApp activateIgnoringOtherApps:YES]; [w makeKeyAndOrderFront:nil];
        if ([command isEqual:@"front"]) {
            [view evaluateJavaScript:@"document.querySelector('iframe[src*=\"/horizon-drive/\"]')?.focus()" completionHandler:nil];
            return;
        }
        for (NSNumber *type in events) {
            NSEvent *e=[NSEvent keyEventWithType:type.unsignedIntegerValue location:NSZeroPoint modifierFlags:0 timestamp:NSProcessInfo.processInfo.systemUptime windowNumber:w.windowNumber context:nil characters:character charactersIgnoringModifiers:character isARepeat:NO keyCode:[character isEqual:@"w"]?13:21];
            [NSApp sendEvent:e];
        }
    }];
    return view;
}
@end
