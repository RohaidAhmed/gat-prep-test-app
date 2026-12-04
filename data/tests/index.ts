import type { Test } from "@/lib/types";
import { test1 } from "./test1";
import { test2 } from "./test2";
import { test3 } from "./test3";
import { generatedTests } from "./builder";

export const tests: Test[] = [test1, test2, test3, ...generatedTests];
export const getTest = (id: string) => tests.find((t) => t.id === id);
