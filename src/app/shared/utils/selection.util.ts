export function getTextOffset(container: HTMLElement, targetNode: Node, targetOffset: number): number {
    let accumulated = 0;
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);

    let node = walker.nextNode();
    while (node) {
        const textNode = node as Text;
        if (textNode === targetNode) {
            return accumulated + targetOffset;
        }

        accumulated += textNode.textContent?.length ?? 0;
        node = walker.nextNode();
    }

    return accumulated;
}

export function normalizeSelectionOffsets(start: number, end: number): { start: number; end: number } {
    return start <= end ? { start, end } : { start: end, end: start };
}

