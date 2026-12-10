export const __rspack_esm_id=5483;export const __rspack_esm_ids=[5483];export const __webpack_modules__={66758(t,e,i){var a=i(86498);function n(t,e,i,n,o,s,r,c){let m=t.id,$=`${i}#${m}`,l=`${n}:not(.${o}, .${s})`,d=`@media only screen and (min-width: ${e})`;return[`${$} { display: grid }`,`${d} {
    ${$} ${(0,a.h)("search")} {
      justify-self: start;
      width: 80%;
    }
  }`,(()=>{let e=(0,a.r)(t,"facets"),i=(0,a.r)(t,"main");if(!e||!i)return"";let n=e.minWidth||"17rem",o=e.maxWidth||"22rem",s=i.minWidth||"50%",r=i.maxWidth||"70rem";return`${d} {
      ${$} {
        grid-template-areas:
        '. .                     atomic-section-search .'
        '. atomic-section-main   atomic-section-main   .';
        grid-template-columns:
          1fr minmax(${n}, ${o}) minmax(${s}, ${r}) 1fr;
        column-gap: var(--atomic-layout-spacing-x);
      }

      ${l} ${$} {
        grid-template-areas:
          '. .                     atomic-section-search .'
          '. atomic-section-facets atomic-section-main   .'
          '. atomic-section-facets .                     .';
      }

      ${l} ${$} ${(0,a.h)("facets")} {
        display: block;
      }
    }`})(),(()=>{let e=(0,a.r)(t,"status");if(!e||!e.querySelector(r))return"";let i=`${$} ${(0,a.h)("status")}`;return`${i} ${c} {
      display: none;
    }

    ${d} {
     ${i} ${c} {
       display: block;
      }

      ${i} ${r} {
        display: none;
       }
    }`})(),`${d} {
      ${$} ${(0,a.h)("horizontal-facets")} > atomic-popover:not(.atomic-hidden) {
        display: block;
      }
    }`].filter(t=>""!==t).join("\n\n")}i.d(e,{_:()=>n})}};
//# sourceMappingURL=5483-c9485bde.js.map