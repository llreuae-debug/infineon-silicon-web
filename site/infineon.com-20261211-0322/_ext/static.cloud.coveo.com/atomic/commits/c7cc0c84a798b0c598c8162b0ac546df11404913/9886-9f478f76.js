export const __rspack_esm_id=9886;export const __rspack_esm_ids=[9886];export const __webpack_modules__={9883(e,n,t){t.r(n);var i=t(65959),o=t(13643),s=t(20930),r=t(80718),l=t(84289),c=t(72754);t(7666);var p=t(59872),a=t(70511),d=t(39171);class h extends s.WF{disconnectedCallback(){this.bindings.interfaceElement.removeEventListener("dblclick",this.handleRelevanceInspectorDoubleClick)}render(){return(0,s.qy)`
      <atomic-modal
        .isOpen=${this.open}
        @close=${()=>this.handleCloseRelevanceInspector()}
        exportparts="footer"
      >
        <p slot="header">Open the relevance inspector</p>
        <p slot="body">The Relevance Inspector will open in the Coveo Administration Console.</p>
        <div slot="footer" class="flex w-full items-center justify-end">
          ${(0,l.v)({props:{style:"outline-primary",class:"mr-2 p-2",onClick:()=>this.handleCloseRelevanceInspector(),text:"Ignore"}})(s.s6)}
          ${(0,l.v)({props:{style:"primary",class:"p-2",onClick:()=>{window.open(this.adminHref,"_blank"),this.handleCloseRelevanceInspector()},text:"Open"}})(s.s6)}
        </div>
      </atomic-modal>
    `}handleCloseRelevanceInspector(){this.open=!1}get adminHref(){let{organizationId:e,environment:n}=this.bindings.engine.state.configuration,t=(0,o.getOrganizationEndpoint)(e,n,"admin"),{searchResponseId:i}=this.bindings.engine.state.search;return`${t}/admin/#/${e}/search/relevanceInspector/${i}`}constructor(...e){super(...e),this.open=!1,this.initialize=()=>{this.bindings.interfaceElement.addEventListener("dblclick",this.handleRelevanceInspectorDoubleClick)},this.handleRelevanceInspectorDoubleClick=e=>{e.altKey&&(this.open=!this.open)}}}(0,i.Cg)([(0,r.wk)(),(0,i.Sn)("design:type","u"<typeof Bindings?Object:Bindings)],h.prototype,"bindings",void 0),(0,i.Cg)([(0,r.wk)(),(0,i.Sn)("design:type","u"<typeof Error?Object:Error)],h.prototype,"error",void 0),(0,i.Cg)([(0,r.wk)()],h.prototype,"open",void 0),(0,i.Cg)([(0,p.B)(),(0,d.o)(),(0,i.Sn)("design:type",Function),(0,i.Sn)("design:paramtypes",[]),(0,i.Sn)("design:returntype",void 0)],h.prototype,"render",null),h=(0,i.Cg)([(0,r.EM)("atomic-relevance-inspector"),(0,a.N)(),c.l],h),t.d(n,{AtomicRelevanceInspector:()=>h})}};
//# sourceMappingURL=9886-9f478f76.js.map