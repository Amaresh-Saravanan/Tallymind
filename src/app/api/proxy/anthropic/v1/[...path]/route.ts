import { handleProxy } from "@/lib/proxy/handler";

type Ctx = { params: Promise<{ path: string[] }> };

export async function POST(request: Request, { params }: Ctx) {
  return handleProxy(request, "anthropic", (await params).path);
}
