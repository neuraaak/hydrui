import { decode, isBlurhashValid } from "blurhash";
import { useLayoutEffect, useRef } from "react";

// A blurhash holds so few details that a small image is enough.
const SIZE = 24;

// The blurred colors of a file, from the short text that hydrus keeps for it.
export function BlurredPreview({ hash }: Readonly<{ hash: string }>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isValid = isBlurhashValid(hash).result;

  useLayoutEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    const image = context.createImageData(SIZE, SIZE);
    image.data.set(decode(hash, SIZE, SIZE));
    context.putImageData(image, 0, 0);
  }, [hash]);

  if (!isValid) return null;
  return (
    <canvas
      ref={canvasRef}
      width={SIZE}
      height={SIZE}
      className="absolute inset-0 size-full"
    />
  );
}
