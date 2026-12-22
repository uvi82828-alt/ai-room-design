import options from "../content/cloud-room-options.json";

export type RoomOption = (typeof options.rooms)[number];
export type StyleOption = (typeof options.styles)[number];
export const CLOUD_ROOM_OPTIONS = options;
export const ROOM_OPTIONS = options.rooms.filter(item => item.enabled);
export const STYLE_OPTIONS = options.styles.filter(item => item.enabled);
export const MOBILE_DEFAULT_STYLE_IDS = options.mobileDefaultStyleIds;
export function roomOption(id: string) { return ROOM_OPTIONS.find(item => item.id === id); }
export function styleOption(id: string) { return STYLE_OPTIONS.find(item => item.id === id); }
export function composeRoomStylePrompt(roomId: string, styleId: string) {
  const room = roomOption(roomId); const style = styleOption(styleId);
  if (!room || !style) throw new Error("Unsupported room or style");
  return `Transform this real ${room.name.toLowerCase()} into a photorealistic ${style.name.toLowerCase()} interior design. ${room.prompt} ${style.prompt} Preserve the existing doors, windows, wall openings, ceiling height, camera viewpoint, perspective, and structural layout. Keep the result architecturally coherent and realistic. Do not add text, logos, watermarks, people, or construction changes. Avoid these incorrect elements: ${style.avoid}`;
}
