export const __rspack_esm_id=7101;export const __rspack_esm_ids=[7101];export const __webpack_modules__={16172(e,s,i){i.r(s);var t=i(65959),a=i(20930),r=i(80718),d=i(34335),n=i(33412),u=i(12593),o=i(39461);class g extends(0,n.Q)(a.WF){connectedCallback(){super.connectedCallback(),this.ariaLiveId=(0,o.lZ)("atomic-aria-live-"),document.addEventListener("atomic/accessibility/findAriaLive",this.onFindAriaLive)}disconnectedCallback(){super.disconnectedCallback(),this.messagesQueue.clear(),this.queuedMessageIds.clear(),document.removeEventListener("atomic/accessibility/findAriaLive",this.onFindAriaLive)}updateMessage(e,s,i){let t=arguments.length>3&&void 0!==arguments[3]&&arguments[3],a=()=>{this.regions={...this.regions,[e]:{assertive:i,message:s}}};if(!s){this.clearQueuedMessages(e),a();return}if(!t){this.clearQueuedMessages(e),this.messagesQueue.enqueue(a,e);return}(this.regions[e]?.message!==s||this.regions[e]?.assertive!==i)&&this.queueMessage(e,s,a)}registerRegion(e,s){e in this.regions||(this.regions={...this.regions,[e]:{assertive:s,message:""}})}clearQueuedMessages(e){for(let s of this.queuedMessageIds.get(e)??[])this.messagesQueue.cancelActionIfQueued(s);this.queuedMessageIds.delete(e)}getMessageQueueId(e,s){return JSON.stringify([e,s])}queueMessage(e,s,i){let t=this.getMessageQueueId(e,s),a=this.queuedMessageIds.get(e)??new Set;a.has(t)||(a.add(t),this.queuedMessageIds.set(e,a),this.messagesQueue.enqueue(()=>{a.delete(t),0===a.size&&this.queuedMessageIds.delete(e),i()},t))}render(){return(0,a.qy)`
      <div style=${(0,d.W)({position:"absolute",display:"block",height:"0",overflow:"hidden",margin:"0"})}>
        ${Object.entries(this.regions).map(e=>{let[s,{assertive:i,message:t}]=e;return(0,a.qy)`
            <div
              id="${this.ariaLiveId}-${s}"
              aria-live="${i?"assertive":"polite"}"
              role="status"
            >
              ${t}
            </div>
          `})}
      </div>
    `}constructor(...e){super(...e),this.regions={},this.messagesQueue=(0,u.r)({delay:500}),this.queuedMessageIds=new Map,this.onFindAriaLive=e=>{e.detail.element=this}}}(0,t.Cg)([(0,r.wk)(),(0,t.Sn)("design:type","u"<typeof Readonly?Object:Readonly)],g.prototype,"regions",void 0),g=(0,t.Cg)([(0,r.EM)("atomic-aria-live")],g),i.d(s,{AtomicAriaLive:()=>g})}};
//# sourceMappingURL=7101-e332362d.js.map