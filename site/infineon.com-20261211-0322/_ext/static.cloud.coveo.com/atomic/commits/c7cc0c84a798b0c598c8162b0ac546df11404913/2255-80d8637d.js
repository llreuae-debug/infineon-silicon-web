export const __rspack_esm_id=2255;export const __rspack_esm_ids=[2255];export const __webpack_modules__={7666(e,t,s){s.r(t);var n=s(65959),i=s(20930),o=s(80718),a=s(1760),r=s(22221),l=s(83979),d=s(70511),c=s(39171),p=s(80802),h=s(72754),u=s(68794),m=s(88963),g=s(89296),y=s(3050),b=s(39461);class f extends(0,m.I)(i.WF){static #e=this.styles=(0,i.AH)`/*! tailwindcss v4.3.3 | MIT License | https://tailwindcss.com */@keyframes scaleUp{0%{opacity:0;transform:scale(.7)translateY(150vh)}to{opacity:1;transform:scale(1)translateY(0)}}@keyframes slideDown{0%{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(150vh)}}article.animate-open{animation:var(--animate-scale-up-modal,scaleUp .5s cubic-bezier(.165,.84,.44,1) forwards)}article.animate-close{animation:var(--animate-slide-down-modal,slideDown .5s linear forwards)}.grid-template-modal{grid-template:". . ."1fr".modal."". . ."3fr/1fr min(30rem,100%) 1fr}`;connectedCallback(){super.connectedCallback(),document.body.addEventListener("keyup",this.handleCloseOnEscape),document.body.addEventListener("touchmove",this.onWindowTouchMove,{passive:!1})}render(){return this.updateBreakpoints(),(0,i.qy)`
      ${(0,r.z)(this.shouldRender,()=>(0,i.qy)`
          <div
            part="backdrop"
            class=${(0,u.k)((0,u.tw)({"top-0 right-0 bottom-0 left-0 z-9999":!0,fixed:"page"===this.boundary,absolute:"page"!==this.boundary,"grid p-6 transition-colors duration-500 ease-in-out grid-template-modal":!this.fullscreen,"bg-[rgba(40,40,40,0.8)]":this.isOpen&&!this.fullscreen,"pointer-events-auto":this.isOpen,"pointer-events-none":!this.isOpen}))}
            @click="${e=>e.target===e.currentTarget&&this.close()}"
            data-nosnippet
          >
            <atomic-focus-trap
              class="contents"
              role="dialog"
              aria-modal=${this.isOpen?"true":"false"}
              aria-labelledby=${this.headerId}
              .source=${this.source}
              .container=${this.container??this}
              ${(0,a.K)(this.focusTrap)}
              .scope=${this.scope??this.bindings?.interfaceElement??document.body}
            >
              ${this.renderContent()}
            </atomic-focus-trap>
          </div>
        `)}
    `}disconnectedCallback(){super.disconnectedCallback(),document.body.removeEventListener("keyup",this.handleCloseOnEscape),document.body.removeEventListener("touchmove",this.onWindowTouchMove)}async initialize(){this.isOpen&&(this.shouldRender=!0,await this.handleToggleOpen(this.isOpen))}async watchToggleOpen(e,t){await this.handleToggleOpen(t??this.isOpen)}addModalOpenedClasses(){let e="atomic-modal-opened";document.body.classList.add(e),this.bindings?.interfaceElement?.classList?.add(e)}createExecutionTracker(){return++this.currentWatchToggleOpenExecution}async handleModalClose(){let e=this.createExecutionTracker();this.removeModalOpenedClasses(),this.setFocusTrapActive(!1),await this.waitForAnimationEnded(),this.onAnimationEnded(),this.isExecutionValid(e)&&(this.shouldRender=!1)}async handleModalOpen(){let e=this.createExecutionTracker();this.shouldRender||(this.shouldRender=!0,await this.updateComplete),this.addModalOpenedClasses(),await this.waitForAnimationEnded(),this.isExecutionValid(e)&&this.setFocusTrapActive(!0)}async handleToggleOpen(e){e?await this.handleModalOpen():await this.handleModalClose()}isExecutionValid(e){return e===this.currentWatchToggleOpenExecution}removeModalOpenedClasses(){let e="atomic-modal-opened";document.body.classList.remove(e),this.bindings?.interfaceElement?.classList?.remove(e)}renderContent(){return(0,i.qy)`
      <article
        part="container"
        class=${(0,u.k)((0,u.tw)({"[grid-area:modal] bg-background text-on-background flex flex-col justify-between overflow-hidden":!0,"animate-open":this.isOpen,"animate-close":!this.isOpen,"absolute inset-0":this.fullscreen,"rounded shadow":!this.fullscreen}))}
        ${(0,a.K)(this.animatableContainer)}
      >
        <header
          part="header-wrapper"
          class=${(0,u.k)((0,u.tw)({"flex flex-col items-center px-6 py-6":!0,"py-4":!this.fullscreen}))}
        >
          <div
            part="header"
            class=${(0,u.k)((0,u.tw)({"flex justify-between w-full max-w-lg text-xl":!0,"font-bold":this.fullscreen}))}
          >
            <div id=${this.headerId} class="contents">
              <slot name="header"></slot>
            </div>
            <slot name="header-actions"></slot>
          </div>
        </header>
        <hr part="header-ruler" class="border-t border-neutral" />
        <div
          part="body-wrapper"
          class=${(0,u.k)((0,u.tw)({"flex w-full grow flex-col items-center overflow-auto [scrollbar-gutter:stable_both-edges]":!0,"px-6 pt-8 pb-5":this.fullscreen,"p-6":!this.fullscreen}))}
        >
          <div
            part="body"
            class="w-full max-w-lg"
            @touchmove=${e=>this.isOpen&&e.stopPropagation()}
          >
            <slot name="body"></slot>
          </div>
        </div>
        <footer
          part="footer-wrapper"
          class=${(0,u.k)((0,u.tw)({"z-10 flex flex-col items-center w-full border-t border-neutral bg-background":!0,"px-6 py-4 shadow-t-lg":this.fullscreen,"bg-neutral-light px-4 py-4.5":!this.fullscreen}))}
        >
          <div part="footer" class="w-full max-w-lg">
            <slot name="footer"></slot>
          </div>
        </footer>
      </article>
    `}setFocusTrapActive(e){this.focusTrap.value&&(this.focusTrap.value.active=e)}waitForAnimationEnded(){return new Promise(e=>{this.animatableContainer.value?(0,g.Jz)(this.animatableContainer.value,"animationend",()=>e()):e()})}constructor(...e){super(...e),this.boundary="page",this.close=()=>(this.isOpen=!1,!1),this.fullscreen=!1,this.isOpen=!1,this.onAnimationEnded=()=>{},this.animatableContainer=(0,a._)(),this.currentWatchToggleOpenExecution=0,this.focusTrap=(0,a._)(),this.headerId=(0,b.lZ)("atomic-modal-header-"),this.shouldRender=!1,this.updateBreakpoints=(0,b.Oo)(()=>(0,y.s)(this)),this.handleCloseOnEscape=e=>{e.key?.toLowerCase()==="escape"&&(this.isOpen&&this.dispatchEvent((0,g.Qv)("close")),this.close&&this.close(),this.isOpen=!1)},this.onWindowTouchMove=e=>{this.isOpen&&e.preventDefault()}}}(0,n.Cg)([(0,o.wk)(),(0,n.Sn)("design:type","u"<typeof AnyBindings?Object:AnyBindings)],f.prototype,"bindings",void 0),(0,n.Cg)([(0,o.wk)(),(0,n.Sn)("design:type","u"<typeof Error?Object:Error)],f.prototype,"error",void 0),(0,n.Cg)([(0,o.MZ)({type:String,reflect:!0}),(0,n.Sn)("design:type",String)],f.prototype,"boundary",void 0),(0,n.Cg)([(0,o.MZ)({type:Object,attribute:!1}),(0,n.Sn)("design:type",Function)],f.prototype,"close",void 0),(0,n.Cg)([(0,o.MZ)({type:Object,attribute:!1}),(0,n.Sn)("design:type","u"<typeof HTMLElement?Object:HTMLElement)],f.prototype,"container",void 0),(0,n.Cg)([(0,o.MZ)({type:Boolean,reflect:!0,converter:l.B})],f.prototype,"fullscreen",void 0),(0,n.Cg)([(0,o.MZ)({type:Boolean,reflect:!0,attribute:"is-open",converter:l.B})],f.prototype,"isOpen",void 0),(0,n.Cg)([(0,o.MZ)({type:Object,attribute:!1}),(0,n.Sn)("design:type",Function)],f.prototype,"onAnimationEnded",void 0),(0,n.Cg)([(0,o.MZ)({type:Object,attribute:!1}),(0,n.Sn)("design:type","u"<typeof HTMLElement?Object:HTMLElement)],f.prototype,"scope",void 0),(0,n.Cg)([(0,o.MZ)({type:Object,attribute:!1}),(0,n.Sn)("design:type","u"<typeof HTMLElement?Object:HTMLElement)],f.prototype,"source",void 0),(0,n.Cg)([(0,c.o)(),(0,n.Sn)("design:type",Function),(0,n.Sn)("design:paramtypes",[]),(0,n.Sn)("design:returntype",void 0)],f.prototype,"render",null),(0,n.Cg)([(0,p.w)("isOpen",{waitUntilFirstUpdate:!1}),(0,n.Sn)("design:type",Function),(0,n.Sn)("design:paramtypes",[Boolean,Boolean]),(0,n.Sn)("design:returntype",Promise)],f.prototype,"watchToggleOpen",null),f=(0,n.Cg)([(0,o.EM)("atomic-modal"),(0,d.N)(),h.l],f),s.d(t,{AtomicModal:()=>f})}};
//# sourceMappingURL=2255-80d8637d.js.map