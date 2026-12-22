/** The parts of page-flip (MIT, github.com/Nodlik/StPageFlip) that the brochure uses; the package ships no types. */
declare module "page-flip" {
  export type FlipState = "user_fold" | "fold_corner" | "flipping" | "read";
  export type Orientation = "portrait" | "landscape";
  export type Settings = {
    width: number; height: number; size: "fixed" | "stretch"; minWidth: number; maxWidth: number; minHeight: number; maxHeight: number;
    showCover: boolean; usePortrait: boolean; drawShadow: boolean; maxShadowOpacity: number; flippingTime: number; startPage: number;
    mobileScrollSupport: boolean; showPageCorners: boolean; disableFlipByClick: boolean; swipeDistance: number; autoSize: boolean;
  };
  type Events = { flip: number; changeState: FlipState; changeOrientation: Orientation; init: { page: number; mode: Orientation } };
  export class PageFlip {
    constructor(root: HTMLElement, settings: Partial<Settings>);
    loadFromHTML(items: HTMLElement[]): void;
    on<K extends keyof Events>(event: K, fn: (e: { data: Events[K] }) => void): this;
    flipNext(corner?: "top" | "bottom"): void;
    flipPrev(corner?: "top" | "bottom"): void;
    flip(page: number, corner?: "top" | "bottom"): void;
    turnToPage(page: number): void;
    getPageCount(): number;
    getCurrentPageIndex(): number;
    getOrientation(): Orientation;
    update(): void;
    /** removes the root element too */
    destroy(): void;
  }
}
