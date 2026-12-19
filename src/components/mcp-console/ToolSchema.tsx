"use client";

import type { JsonValue } from "@/data/mcp-console-demo";
import text from "@/utils/mcp-console.pt-BR.json";
import { CopyJsonButton, JsonCode } from "./JsonViewer";

export function ToolSchema({ value }: { value: JsonValue }) {
  return <div className="space-y-ds-md">
    <div className="flex items-center justify-between gap-ds-md">
      <h3 className="text-body font-medium">{text.schema}</h3>
      <CopyJsonButton value={JSON.stringify(value, null, 2)} />
    </div>
    <JsonCode value={value} />
  </div>;
}
