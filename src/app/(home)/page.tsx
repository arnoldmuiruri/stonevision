"use client";
import { useState, useRef, useCallback } from "react";
import { DropZone } from "@/components/upload/DropZone";
import { MaskEditor } from "@/components/canvas/MaskEditor";
import { CanvasRenderer } from "@/components/canvas/CanvasRenderer";
import { SwatchGrid } from "@/components/materials/SwatchGrid";
import { DownloadAllButton } from "@/components/materials/DownloadAllButton";
import { CompareSlider } from "@/components/ui/CompareSlider";
import { LeadForm } from "@/components/lead-capture/LeadForm";
import { useUpload } from "@/hooks/useUpload";
import { useSegmentation } from "@/hooks/useSegmentation";
import { useMaterials } from "@/hooks/useMaterials";
import type { Material } from "@/types";

type Step = "upload" | "click" | "segmenting" | "visualize";

export default function HomePage() {
  const [step, setStep] = useState<Step>("upload");
  const [maskUrl, setMaskUrl] = useState<string | null>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [patternScale, setPatternScale] = useState(1);
  const [renderedCanvas, setRenderedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [showCompare, setShowCompare] = useState(false);
  const [leadDone, setLeadDone] = useState(false);

  const { status: uploadStatus, uploadedUrl, previewUrl, upload, reset: resetUpload } = useUpload();
  const { result: segmentResult, segment, reset: resetSegment } = useSegmentation();
  const { materials } = useMaterials();

  const activeMaskUrl = maskUrl ?? segmentResult?.maskUrl ?? null;

  const handleFile = async (file: File) => {
    const url = await upload(file);
    if (url) setStep("click");
  };

  const handleImageClick = useCallback(
    (e: React.MouseEvent<HTMLImageElement>, resolvedUrl: string) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      setStep("segmenting");
      segment(resolvedUrl, { x, y }).then(() => setStep("visualize"));
    },
    [segment]
  );

  const handleMaskChange = (url: string) => setMaskUrl(url);

  const handleMaterialSelect = (m: Material) => {
    setSelectedMaterial(m);
    setShowCompare(false);
  };

  const handleReset = () => {
    resetUpload();
    resetSegment();
    setStep("upload");
    setMaskUrl(null);
    setSelectedMaterial(null);
    setRenderedCanvas(null);
    setShowCompare(false);
    setLeadDone(false);
  };

  return (
    <main className="min-h-screen bg-stone-50">
      <header className="border-b border-stone-200 bg-white px-6 py-4 sticky top-0 z-10">
        <div className="mx-auto max-w-6xl flex items-center justify-between">
          <h1 className="text-lg font-bold tracking-tight text-stone-800">
            Stone<span className="text-stone-400">Vision</span>
          </h1>
          <div className="flex items-center gap-3">
            {step === "visualize" && uploadedUrl && (
              <DownloadAllButton
                imageUrl={uploadedUrl}
                maskUrl={activeMaskUrl}
                materials={materials}
                patternScale={patternScale}
              />
            )}
            {step !== "upload" && (
              <button onClick={handleReset} className="text-sm text-stone-400 hover:text-stone-600">
                Start over
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8">

        {/* Step: Upload */}
        {step === "upload" && (
          <div className="max-w-xl mx-auto">
            <div className="mb-8 text-center">
              <h2 className="text-2xl font-bold text-stone-800">Visualize your new countertops</h2>
              <p className="mt-2 text-stone-500">Upload a kitchen or bathroom photo to get started.</p>
            </div>
            <DropZone
              onFile={handleFile}
              status={uploadStatus === "uploading" ? "uploading" : uploadStatus === "done" ? "done" : "idle"}
            />
          </div>
        )}

        {/* Step: Click to identify countertop */}
        {step === "click" && previewUrl && (
          <div className="max-w-2xl mx-auto flex flex-col gap-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 flex items-center gap-3">
              <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5" />
              </svg>
              <p className="text-sm text-blue-700 font-medium">
                Click anywhere on your countertop to identify it
              </p>
            </div>
            <div className="relative rounded-xl overflow-hidden border border-stone-200 shadow-sm">
              <img
                src={previewUrl}
                alt="Your kitchen"
                className="w-full cursor-crosshair select-none"
                draggable={false}
                onClick={(e) => uploadedUrl && handleImageClick(e, uploadedUrl)}
              />
              <div className="absolute inset-0 pointer-events-none ring-2 ring-blue-300 ring-opacity-50 rounded-xl" />
            </div>
            <p className="text-center text-xs text-stone-400">
              Click directly on the countertop surface
            </p>
          </div>
        )}

        {/* Step: Segmenting */}
        {step === "segmenting" && (
          <div className="max-w-xl mx-auto text-center py-16">
            {previewUrl && (
              <img src={previewUrl} alt="Uploaded" className="rounded-xl mb-6 mx-auto max-h-64 object-contain opacity-60" />
            )}
            <div className="flex items-center justify-center gap-3 text-stone-600">
              <svg className="animate-spin h-5 w-5 text-stone-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span className="text-sm">Detecting countertop surface…</span>
            </div>
          </div>
        )}

        {/* Step: Visualize */}
        {step === "visualize" && uploadedUrl && previewUrl && (
          <div className="flex flex-col lg:flex-row gap-6 items-start">

            {/* Left: canvas */}
            <div className="flex-1 min-w-0 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowCompare(false)}
                  className={`text-sm px-3 py-1.5 rounded-lg font-medium transition-colors ${!showCompare ? "bg-stone-800 text-white" : "text-stone-500 hover:bg-stone-100"}`}
                >
                  Edit mask
                </button>
                {selectedMaterial && (
                  <button
                    onClick={() => setShowCompare(true)}
                    className={`text-sm px-3 py-1.5 rounded-lg font-medium transition-colors ${showCompare ? "bg-stone-800 text-white" : "text-stone-500 hover:bg-stone-100"}`}
                  >
                    Compare
                  </button>
                )}
              </div>

              {!showCompare ? (
                <MaskEditor
                  imageUrl={previewUrl}
                  maskUrl={activeMaskUrl}
                  onMaskChange={handleMaskChange}
                />
              ) : (
                <CompareSlider beforeUrl={previewUrl} afterCanvas={renderedCanvas} />
              )}

              {selectedMaterial && (
                <label className="flex items-center gap-3 text-sm text-stone-600">
                  <span className="shrink-0">Pattern scale</span>
                  <input
                    type="range" min={0.5} max={3} step={0.1}
                    value={patternScale}
                    onChange={(e) => setPatternScale(Number(e.target.value))}
                    className="flex-1"
                  />
                  <span className="w-8 text-right">{patternScale.toFixed(1)}×</span>
                </label>
              )}
            </div>

            {/* Right: materials + lead form */}
            <div className="w-full lg:w-72 xl:w-80 shrink-0 flex flex-col gap-6 lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
              <div className="bg-white rounded-xl border border-stone-200 p-4">
                <h3 className="text-sm font-semibold text-stone-700 mb-3">Choose a material</h3>
                <SwatchGrid
                  materials={materials}
                  selected={selectedMaterial}
                  onSelect={handleMaterialSelect}
                />
              </div>

              {selectedMaterial && !leadDone && (
                <div className="bg-white rounded-xl border border-stone-200 p-4">
                  <LeadForm
                    uploadedImageUrl={uploadedUrl}
                    renderedCanvas={renderedCanvas}
                    selectedMaterial={selectedMaterial}
                    onSuccess={() => setLeadDone(true)}
                  />
                </div>
              )}

              {leadDone && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-sm text-green-700 text-center">
                  Quote sent! We'll be in touch soon.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Hidden renderer */}
        {step === "visualize" && uploadedUrl && (
          <div className="hidden">
            <CanvasRenderer
              imageUrl={uploadedUrl}
              maskUrl={activeMaskUrl}
              material={selectedMaterial}
              patternScale={patternScale}
              onReady={setRenderedCanvas}
            />
          </div>
        )}
      </div>
    </main>
  );
}
