// Shared by the server and the admin's browser, so nothing secret in here.

/** Places the admin can fill, as in board_slots. 1 to 8 show stories when nothing is pinned there. */
export const BOARD_PLACES = 10;
export const BOARD_STORY_PLACES = 8;

/** Same limits as the board-videos bucket. */
export const BOARD_VIDEO_TYPE = "video/mp4";
export const BOARD_VIDEO_MAX_BYTES = 10 * 1024 * 1024;

export const BOARD_TITLE_MAX = 60;
export const BOARD_LABEL_MAX = 30;
/** The big line the admin can write on a story card. About 15 characters fit in one row. */
export const CARD_LINE_MAX = 40;

export type BoardSlotInput =
  | { place: number; kind: "story"; postId: string }
  | { place: number; kind: "video"; path: string; title: string; label: string; postId: string | null };
