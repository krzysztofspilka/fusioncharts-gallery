import { describe, expect, it } from "vitest";
import { drawsInSoftware } from "@/lib/webgl";

const context = (renderer: string) => ({ RENDERER: 1, getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 2 }), getParameter: () => renderer }) as unknown as WebGLRenderingContext;

describe("drawsInSoftware", () => {
  it("knows the renderers that draw on the processor", () => {
    for (const name of ["ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)", "llvmpipe (LLVM 15.0.7, 256 bits)", "ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)"])
      expect(drawsInSoftware(context(name)), name).toBe(true);
  });

  it("leaves graphics chips alone", () => {
    for (const name of ["ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)", "ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)", "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)", "Mali-G78"])
      expect(drawsInSoftware(context(name)), name).toBe(false);
  });
});
