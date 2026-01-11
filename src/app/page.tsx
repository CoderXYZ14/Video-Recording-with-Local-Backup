"use client";

import { useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";

export default function Home() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  const videos = useLiveQuery(() => db.videos.toArray()) ?? [];

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      streamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });

        await db.videos.add({
          id: crypto.randomUUID(),
          blob,
          status: "pending",
          createdAt: Date.now(),
        });

        streamRef.current?.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (error) {
      alert("Camera not available");
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  }

  async function deleteVideo(id: string) {
    await db.videos.delete(id);
  }

  return (
    <main className="p-4 text-sm text-gray-900">
      <h2 className="mb-3 font-medium">Video recording spike</h2>

      <div className="mb-4 border">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-full bg-black"
        />
      </div>

      <div className="mb-6 flex gap-2">
        <button
          onClick={startRecording}
          disabled={isRecording}
          className="border px-3 py-1 disabled:opacity-50"
        >
          start
        </button>

        <button
          onClick={stopRecording}
          disabled={!isRecording}
          className="border px-3 py-1 disabled:opacity-50"
        >
          stop
        </button>
      </div>

      <div className="border-t pt-3">
        <h3 className="mb-2 font-medium">stored videos</h3>

        {videos.length === 0 && <div className="text-gray-500">no videos</div>}

        <div className="space-y-3">
          {videos.map((v) => (
            <div key={v.id} className="border p-2">
              <div className="mb-1 flex justify-between text-xs text-gray-600">
                <span>{new Date(v.createdAt).toLocaleString()}</span>
                <button onClick={() => deleteVideo(v.id)} className="underline">
                  delete
                </button>
              </div>

              <video
                controls
                playsInline
                className="w-full bg-black"
                src={URL.createObjectURL(v.blob)}
              />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
