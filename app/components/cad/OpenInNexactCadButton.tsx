"use client";
import { useState } from "react";
import { buildNexactCadDeepLink,type NexactCadDeepLinkIntent } from "@/app/modules/cad-integration/domain/cad-deep-link";

export function OpenInNexactCadButton({intent,label="Abrir no NexactCAD",className="secondary-button"}:{intent:NexactCadDeepLinkIntent;label?:string;className?:string}){
  const [feedback,setFeedback]=useState("");
  const open=()=>{setFeedback("Abrindo no NexactCAD…");window.location.assign(buildNexactCadDeepLink(intent));window.setTimeout(()=>setFeedback("Se o aplicativo não abriu, abra ou instale uma versão compatível do NexactCAD e tente novamente."),1600);};
  const feedbackId=`cad-open-feedback-${intent.action}-${intent.projectId}`;
  return <span><button type="button" className={className} onClick={open} aria-describedby={feedback?feedbackId:undefined}>{label}</button>{feedback?<small id={feedbackId} role="status" aria-live="polite">{feedback}</small>:null}</span>;
}
