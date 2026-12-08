import { adzuna } from "./adzuna";
import { ashby } from "./ashby";
import { greenhouse } from "./greenhouse";
import { lever } from "./lever";
import { mockBoard, mockCareers } from "./mock";
import { smartrecruiters } from "./smartrecruiters";
import { stubs } from "./stubs";
import type { Connector } from "./types";
import { usajobs } from "./usajobs";

export const CONNECTORS: Connector[] = [greenhouse, lever, ashby, smartrecruiters, adzuna, usajobs, mockCareers, mockBoard, ...stubs];

export function getConnector(key: string): Connector | undefined {
  return CONNECTORS.find((c) => c.key === key);
}
