import { type Disposer, type DshHostContext } from './types.js';
export declare const name: "dsh-audio-transcribe";
export declare const inject: readonly ["logger"];
export declare function apply(ctx: DshHostContext): Disposer;
export default apply;
