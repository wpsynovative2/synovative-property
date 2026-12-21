import * as T3 from "three";
import { looks, projector } from "@/lib/stage";
import { shapeOf } from "./homeShape";

/** Development only: what tools/home-source.js needs to take the source pictures of the homes from the browser console. */
Object.assign(window, { T3, shapeOf, projector, looks });
