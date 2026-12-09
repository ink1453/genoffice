// Publish Copy as Picture only while its pasteboard generation is current.
#import <AppKit/AppKit.h>

int main(int argc, const char **argv) {
    @autoreleasepool {
        NSPasteboard *board = NSPasteboard.generalPasteboard;
        if (argc == 1) {
            printf("%ld\n", (long)board.changeCount);
            return 0;
        }
        if (argc != 2) return 1;
        NSInteger expected = atol(argv[1]);
        NSData *png = [NSFileHandle.fileHandleWithStandardInput readDataToEndOfFile];
        if (!png.length || board.changeCount != expected) return 1;

        NSPasteboardItem *item = [[NSPasteboardItem alloc] init];
        if (![item setData:png forType:NSPasteboardTypePNG]) return 1;
        if (board.changeCount != expected) return 1;
        [board clearContents];
        return [board writeObjects:@[item]] ? 0 : 1;
    }
}
