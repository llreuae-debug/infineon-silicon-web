let tempType = document.getElementById("datalayer-pagetype")?.value;
if (tempType?.split("/").pop() == "homepage-template") {
  var pageTypeValue = "homePage";
  //for stageBanner pageType
  var newData = { "pageType": pageTypeValue, "language": language };
  var prevData = JSON.parse(sessionStorage.getItem("pageValue"));
  sessionStorage.setItem("pageValue", JSON.stringify({ ...prevData, ...newData }));
}

window.dataLayer = window.dataLayer || []; // page and user info datalayer
window.dataLayer.push({
  event: "pageMeta",
  page: {
    pageInfo: {
      pageType: pageTypeValue,
      language: language,
      cmsId: cmsId,
      activeCurrency: ifxResolveCurrency()
    }
  },
  user: {
    segment: {
      ...userDetailsForDataLayer,
      loggedIn: loggedIn,
      country: '',
      VID: VIDValue
    }
  }
});