/** Script-tag build without auto-attachment: exposes window.FusionLens. */
import { FusionLens } from './index';

(globalThis as { FusionLens?: typeof FusionLens }).FusionLens = FusionLens;
