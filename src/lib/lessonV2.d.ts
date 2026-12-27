export type LessonTemplate = "hero_card"|"split_visual"|"step_lab"|"quiz_focus";
export type LessonLayoutMode = "flow"|"free";
export type LessonElementType = "title"|"text"|"media"|"icon"|"note"|"simulation"|"question"|"rich_html"|"game";
export interface LessonAsset { id:string; kind:"image"|"svg_icon"; url?:string; svgMarkup?:string; alt:string }
export interface LessonElementV2 { id:string; type:LessonElementType; order:number; span:"full"|"half"; layout:{x:number;y:number;w:number;h:number;z?:number}; props:Record<string,unknown>&{variant?:string;assetId?:string;imageUrl?:string;iconName?:string} }
export interface LessonPageV2 { id:string; order:number; title:string; template:LessonTemplate; layoutMode:LessonLayoutMode; background:string|{type:"color"|"image";value:string}; narration:string; elements:LessonElementV2[] }
export interface LessonV2 { id?:string; seedKey?:string; ownerId?:string; title:string; subjectId?:string|null; grade?:number|null; description?:string; coverImage?:string; status?:string; publishedAt?:string|null; createdAt?:string; updatedAt?:string; schemaVersion:2; assets:LessonAsset[]; objectives:string[]; pages:LessonPageV2[] }
export declare function migrateFreeToFlow(lessonData:unknown):LessonV2;
export declare function normalizeLessonNarration(rawNarration:unknown,elements?:LessonElementV2[]):string;
export declare function dedupeAdjacentRichHtml(elements?:LessonElementV2[]):LessonElementV2[];
export declare function moveElementBetweenPages(pages:LessonPageV2[],params:{elementId:string;fromPageId?:string;toPageId:string;toIndex?:number}):LessonPageV2[];
