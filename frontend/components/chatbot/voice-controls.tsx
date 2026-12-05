"use client";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import { AssistantMascot, type AssistantMood } from "./assistant-mascot";

type Recognition = {
 lang:string; continuous:boolean; interimResults:boolean;
 onresult:((event:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;
 onerror:((event:{error:string})=>void)|null; onend:(()=>void)|null;
 start:()=>void; stop:()=>void; abort:()=>void;
};
type VoiceWindow = Window & {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};
type Reply = {id:string;content:string;error?:boolean};
// Browser capabilities never change after load: false on the server and during hydration, the real value afterwards.
const noSubscribe = () => () => {};
const hasRecognition = () => {const w=window as VoiceWindow;return Boolean(w.SpeechRecognition||w.webkitSpeechRecognition);};
const hasSynthesis = () => "speechSynthesis" in window;
const serverFalse = () => false;
const errorMessage = (code:string) => {
 if (["not-allowed","service-not-allowed","NotAllowedError","SecurityError"].includes(code)) return "Microphone blocked. In Chrome, open the site controls beside the address, allow Microphone, then try again.";
 if (["audio-capture","NotFoundError","NotReadableError"].includes(code)) return "No working microphone found. Check your device or headset and try again.";
 if(code === "network") return "Chrome’s speech service could not connect. Check your connection, turn off a blocking VPN if needed, or use text chat.";
 if(code === "no-speech") return "I didn’t hear a question. Tap Start voice conversation and try again.";
 return "Voice input could not start. Try again in an updated Chrome browser, or use text chat.";
};

export function VoiceControls({open,busy,reply,onTranscript,onMoodChange}:{open:boolean;busy:boolean;reply?:Reply;onTranscript:(text:string)=>void;onMoodChange:(mood:AssistantMood)=>void}) {
 const supported=useSyncExternalStore(noSubscribe,hasRecognition,serverFalse);
 const canSpeak=useSyncExternalStore(noSubscribe,hasSynthesis,serverFalse);
 const [active,setActive]=useState(false);
 const [permission,setPermission]=useState<"prompt"|"granted"|"denied">("prompt");
 const [mood,setMood]=useState<AssistantMood>("idle");
 const [language,setLanguage]=useState("en-IN");
 const [notice,setNotice]=useState("");
 // Id of the latest reply when a spoken question was sent; null when no answer is awaited.
 const [awaiting,setAwaiting]=useState<string|null>(null);
 const [toSpeak,setToSpeak]=useState<Reply|null>(null);
 const [wasOpen,setWasOpen]=useState(open);
 // React to prop changes while rendering (no effect round-trip). Side effects follow in the effects below.
 if(open!==wasOpen){
  setWasOpen(open);
  if(!open){setActive(false);setMood("idle");setNotice("");setAwaiting(null);setToSpeak(null);}
 }
 if(awaiting!==null&&!busy&&reply&&reply.id!==awaiting){
  setAwaiting(null);setToSpeak(reply);
  if(reply.error)setActive(false);
 }
 const session=useRef(false),audioVersion=useRef(0);
 const recognition=useRef<Recognition|null>(null);
 const utteranceRef=useRef<SpeechSynthesisUtterance|null>(null);
 const playbackTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const callbacks=useRef({onTranscript,onMoodChange});
 const current=useRef({language,reply});
 useEffect(()=>{callbacks.current={onTranscript,onMoodChange};current.current={language,reply};});
 function changeMood(next:AssistantMood){setMood(next);callbacks.current.onMoodChange(next);}
 // Ends recording and playback without touching React state (safe from effect cleanups).
 function release(){
  session.current=false;audioVersion.current++;
  if(playbackTimer.current)clearTimeout(playbackTimer.current);
  recognition.current?.abort();recognition.current=null;
  window.speechSynthesis?.cancel();utteranceRef.current=null;
 }
 function stop(message="Voice conversation stopped."){
  release();
  setActive(false);setAwaiting(null);changeMood("idle");setNotice(message);
 }
 function listen(){
  if(!session.current)return;
  const w=window as VoiceWindow;const Constructor=w.SpeechRecognition||w.webkitSpeechRecognition;
  if(!Constructor){stop("This browser does not support voice input. Please use text chat.");return;}
  const instance=new Constructor();recognition.current=instance;
  instance.lang=current.current.language;instance.continuous=false;instance.interimResults=false;
  let transcript="",failed=false;
  instance.onresult=event=>{transcript=Array.from(event.results).map(result=>result[0].transcript).join(" ").trim();};
  instance.onerror=event=>{failed=true;if(session.current)stop(errorMessage(event.error));};
  instance.onend=()=>{
   if(recognition.current===instance)recognition.current=null;
   if(!session.current||failed)return;
   if(!transcript){stop(errorMessage("no-speech"));return;}
   setAwaiting(current.current.reply?.id??"");
   changeMood("thinking");setNotice("Thinking about your question…");
   callbacks.current.onTranscript(transcript);
  };
  try{instance.start();changeMood("listening");setNotice("Listening. Ask your question; I’ll send it and speak the answer automatically.");}
  catch{stop(errorMessage("start"));}
 }
 // Starts playback. Returns a message if it could not start synchronously; the caller decides how to stop.
 function speak(text:string,resumeListening:boolean):string|undefined{
  if(!window.speechSynthesis)return "Spoken audio is unavailable. Please read the reply in chat.";
  const version=++audioVersion.current;
  window.speechSynthesis.cancel();window.speechSynthesis.resume();
  const clean=text.replace(/\*\*/g,"").replace(/\/(?:build-your-proposal|services)[^\s]*/g,"the service link in this chat").slice(0,6000);
  const utterance=new SpeechSynthesisUtterance(clean);utteranceRef.current=utterance;
  utterance.lang=/[\u0900-\u097f]/.test(clean)?"hi-IN":current.current.language;
  const voice=window.speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith(utterance.lang.slice(0,2)));if(voice)utterance.voice=voice;
  utterance.onstart=()=>{if(playbackTimer.current)clearTimeout(playbackTimer.current);if(version===audioVersion.current){changeMood("speaking");setNotice("Speaking…");}};
  utterance.onend=()=>{if(playbackTimer.current)clearTimeout(playbackTimer.current);if(version!==audioVersion.current)return;utteranceRef.current=null;changeMood("idle");if(resumeListening&&session.current)listen();else setNotice("Reply finished.");};
  utterance.onerror=()=>{if(version===audioVersion.current)stop("Chrome could not play the voice. Check media volume and site sound permission, then tap Read reply to try again.");};
  playbackTimer.current=setTimeout(()=>{if(version===audioVersion.current)stop("Chrome did not start the audio. Check media volume and site sound permission, then tap Read reply.");},8000);
  try{window.speechSynthesis.speak(utterance);}catch{return "Audio could not start. Check your volume and tap Read reply.";}
 }
 async function start(){
  if(active){stop();return;}
  if(!supported||!canSpeak){setNotice("Voice conversation is unavailable in this browser. Please use text chat or open the site directly in Chrome.");return;}
  audioVersion.current++;if(playbackTimer.current)clearTimeout(playbackTimer.current);window.speechSynthesis?.cancel();
  session.current=true;setActive(true);setNotice("Requesting microphone access…");
  try{
   if(window.isSecureContext===false)throw new Error("Voice needs a secure HTTPS page.");
   if(navigator.mediaDevices?.getUserMedia){
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    stream.getTracks().forEach(track=>track.stop());setPermission("granted");
   }
   if(session.current)listen();
  }catch(error){
   if(error instanceof Error && ["NotAllowedError","SecurityError"].includes(error.name))setPermission("denied");
   stop(errorMessage(error instanceof Error?error.name:"start"));
  }
 }
 // Effect Events: called from the effects below, reading the latest state without re-running them.
 const onPageHidden=useEffectEvent(()=>{if(session.current)stop("Voice stopped because the page is in the background. Tap Start to resume.");});
 const onMicPermission=useEffectEvent((state:PermissionState)=>{setPermission(state);if(state==="denied")stop(errorMessage("not-allowed"));});
 const onReplyReady=useEffectEvent((next:Reply)=>{
  if(next.error)session.current=false;
  const failure=speak(next.content,!next.error);
  // Report a start failure from a timer callback, like the other playback errors, not from the effect body.
  if(failure){if(playbackTimer.current)clearTimeout(playbackTimer.current);playbackTimer.current=setTimeout(()=>stop(failure),0);}
 });
 useEffect(()=>{window.speechSynthesis?.getVoices();return release;},[]);
 useEffect(()=>{
  let disposed=false;let status:PermissionStatus|undefined;
  if(navigator.permissions?.query)void navigator.permissions.query({name:"microphone" as PermissionName}).then(result=>{
   if(disposed)return;status=result;onMicPermission(result.state);result.onchange=()=>onMicPermission(result.state);
  }).catch(()=>{});
  return()=>{disposed=true;if(status)status.onchange=null;};
 },[]);
 useEffect(()=>{const visibility=()=>{if(document.hidden)onPageHidden();};document.addEventListener("visibilitychange",visibility);return()=>document.removeEventListener("visibilitychange",visibility);},[]);
 // Closing must stop both recording and playback (UI state is reset during render above).
 useEffect(()=>{if(!open){release();callbacks.current.onMoodChange("idle");}},[open]);
 useEffect(()=>{if(toSpeak)onReplyReady(toSpeak);},[toSpeak]); // Each reply is spoken once.
 return <div className="mb-3 rounded-xl border border-primary/20 bg-primary-light/45 p-3">
  <div className="flex items-center gap-3">
   <AssistantMascot mood={busy?"thinking":mood} className="size-20 shrink-0" />
   <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-[#123967]">Talk to Sun</p><p role="status" className="mt-1 text-xs leading-relaxed text-text-muted">{notice||(supported&&canSpeak?"A voice conversation: you speak, I answer aloud.":"Voice unavailable here. Text chat still works; try opening this page directly in Chrome.")}</p></div>
  </div>
  {!active && permission!=="granted" && <div className="mt-2 rounded-lg border border-primary/20 bg-white p-3 text-xs leading-relaxed">
   <p className="font-semibold">{permission==="denied" ? "Microphone access is blocked" : "Microphone permission"}</p>
   <p className="mt-1">{permission==="denied" ? "Open Chrome’s site controls beside the address → Permissions → Microphone → Allow. Then return here and try again." : "Choose Enable mic & start below, then Allow in your browser’s permission prompt. Chrome controls whether access is one-time or remembered."}</p>
   <button type="button" onClick={()=>{stop("Text chat selected. Type your question below.");document.getElementById("chat-input")?.focus();}} className="mt-2 min-h-9 text-primary underline">Use text chat instead</button>
  </div>}
  <div className="mt-2 flex flex-wrap items-center gap-2">
   <label className="sr-only" htmlFor="assistant-language">Voice language</label>
   <select id="assistant-language" value={language} disabled={active||mood==="speaking"} onChange={event=>setLanguage(event.target.value)} className="min-h-10 rounded-lg border border-line bg-white px-2 text-xs"><option value="en-IN">English</option><option value="hi-IN">हिन्दी</option></select>
   <button type="button" disabled={!active&&(busy||!supported||!canSpeak)} onClick={()=>void start()} aria-pressed={active} className="flex min-h-11 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-white disabled:opacity-45">{active?<Square className="size-4"/>:<Mic className="size-4"/>}{active?"End voice conversation":permission==="granted"?"Start voice conversation":permission==="denied"?"Retry microphone":"Enable mic & start"}</button>
   {active&&mood==="listening"&&<button type="button" onClick={()=>recognition.current?.stop()} className="min-h-10 rounded-lg border border-primary/30 px-3 text-xs">Send spoken question</button>}
   {canSpeak&&<button type="button" disabled={busy||!reply||active} onClick={()=>{if(mood==="speaking"){stop();return;}const failure=speak(reply?.content??"",false);if(failure)stop(failure);}} className="flex min-h-10 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs disabled:opacity-40"><Volume2 className="size-4"/>{mood==="speaking"?"Stop audio":"Read reply"}</button>}
  </div>
  <p className="mt-2 text-[10px] leading-relaxed text-text-muted">Mic starts only when you choose voice. Speech uses your browser’s service. You can end the conversation anytime.</p>
 </div>;
}
