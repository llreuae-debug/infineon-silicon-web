
//Generated at Mon, 18 May 2026 13:15:56 GMT
const AHR_ALL_PATCHES = {"https://www.infineon.com/cms/en/product/clocks-timing-solutions/":{"title":"Clocks and timing solutions for many applications | Infineon"},"https://www.infineon.com/cms/en/product/rf/rf-switches-spxt-dpxt/":{"title":"RF switches for IoT and 5G applications | Infineon"},"https://www.infineon.com/cms/en/product/transceivers/":{"title":"Transceivers for automotive and industrial uses | Infineon"},"https://www.infineon.com/part/XMC1403-Q040X0128-AA":{"metaDescription":"Discover the features and applications of the XMC1403-Q040X0200-AA, a 32-bit industrial microcontroller based on the Arm® Cortex®-M0 architecture from Infineon."},"https://www.infineon.com/products/power/mosfet":{"metaDescription":"Discover Infineon's innovative power MOSFETs designed for optimal efficiency and high performance, suitable for automotive, industrial, and consumer applications.","title":"Power MOSFETs: Enhance Efficiency and Design Flexibility | Infineon"},"https://www.infineon.com/products/rf/rf-switches-spxt-dpxt":{"title":"RF switches for IoT and 5G applications | Infineon"},"https://www.infineon.com/products/transceivers":{"title":"Transceivers for automotive and industrial uses | Infineon"}};
const excludedElements = [
  "input",
  "button",
  "select",
  "textarea",
  "option",
  "label",
  "a",
  "area",
  "script",
  "style",
  "noscript",
  "pre",
  "code",
  "svg",
  "math",
  "audio",
  "video",
  "track",
  "template",
];
function wrapLinkOpportunity(pageText, keyword, url) {
  const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(
    "(^|\\s|[^\\w'\\u2019`´\\u2018\\u201B\\u02BC\\u02BB])(" +
      escapedKeyword +
      ")(?=\\s|$|[^\\w'\\u2019`´\\u2018\\u201B\\u02BC\\u02BB])",
    "i",
  );
  return pageText.replace(regex, (match, prefix, keyword) => {
    return prefix + '<a href="' + url + '">' + keyword + "</a>";
  });
}
function isKeywordAlreadyLinked(keyword, htmlContent) {
  const htmlWithoutComments = htmlContent.replace(/<!--[\s\S]*?-->/g, "");
  const anchorRegex = /<a[^>]*>(.*?)<\/a>/gi;
  let anchorMatch;
  while ((anchorMatch = anchorRegex.exec(htmlWithoutComments)) !== null) {
    const anchorText = anchorMatch[1].trim();
    if (anchorText.toLowerCase() === keyword.toLowerCase()) {
      return true;
    }
  }
  return false;
}
function filterExistingExactLinks(linkOpportunities, htmlContent) {
  return linkOpportunities.filter((opportunity) => {
    return !isKeywordAlreadyLinked(opportunity.keyword, htmlContent);
  });
}
function processRobotsDirectives(
  { pageIsNofollow, pageIsNoindex },
  existingRobots,
) {
  if (pageIsNofollow !== undefined) {
    if (pageIsNofollow) {
      if (existingRobots.has("all")) {
        existingRobots.delete("all");
        existingRobots.add("index");
        existingRobots.add("nofollow");
      } else if (!existingRobots.has("none")) {
        existingRobots.add("nofollow");
        existingRobots.delete("follow");
      }
    } else {
      if (existingRobots.has("none")) {
        existingRobots.delete("none");
        existingRobots.add("follow");
        existingRobots.add("noindex");
      } else if (!existingRobots.has("all")) {
        existingRobots.add("follow");
        existingRobots.delete("nofollow");
      }
    }
  }
  if (pageIsNoindex !== undefined) {
    if (pageIsNoindex) {
      if (existingRobots.has("all")) {
        existingRobots.delete("all");
        existingRobots.add("follow");
        existingRobots.add("noindex");
      } else if (!existingRobots.has("none")) {
        existingRobots.add("noindex");
        existingRobots.delete("index");
      }
    } else {
      if (existingRobots.has("none")) {
        existingRobots.delete("none");
        existingRobots.add("index");
        existingRobots.add("nofollow");
      } else if (!existingRobots.has("all")) {
        existingRobots.add("index");
        existingRobots.delete("noindex");
      }
    }
  }
}

const clearTags = (tags) => {
  tags.forEach((tag) => {
    tag.parentNode.removeChild(tag);
  });
};
const processLinkOpportunityInDOM = (keyword, url) => {
  const notSelectors = excludedElements
    .map((tag) => ":not(" + tag + ")")
    .join("");
  const selector = "*" + notSelectors;
  const candidateElements = document.body.querySelectorAll(selector);
  const elementsToCheck = [
    document.body,
    ...Array.from(candidateElements),
  ].filter((element) => {
    if (element.closest(excludedElements.join(", "))) {
      return false;
    }
    if (element.closest("[contenteditable]")) {
      return false;
    }
    return true;
  });
  for (const element of elementsToCheck) {
    const textNodes = Array.from(element.childNodes).filter(
      (node) => node.nodeType === Node.TEXT_NODE,
    );
    for (const textNode of textNodes) {
      const updatedText = wrapLinkOpportunity(
        textNode.textContent,
        keyword,
        url,
      );
      if (updatedText !== textNode.textContent) {
        const parent = textNode.parentNode;
        const originalHTML = parent.innerHTML;
        const tempDiv = document.createElement("div");
        tempDiv.textContent = textNode.textContent;
        const encodedText = tempDiv.innerHTML;
        parent.innerHTML = originalHTML.replace(encodedText, updatedText);
        return;
      }
    }
  }
};
const processPatch = ({
  title,
  metaDescription,
  canonical,
  pageIsNofollow,
  pageIsNoindex,
  link_context,
  alt,
}) => {
  if (title) {
    const titleTags = Array.from(document.getElementsByTagName("title"));
    if (titleTags.length > 1) {
      const extraTags = titleTags.slice(1);
      clearTags(extraTags);
    }
    document.title = title;
  }
  if (metaDescription) {
    const metaDescriptionTags = Array.from(
      document.querySelectorAll('meta[name="description"]'),
    );
    if (metaDescriptionTags.length === 0) {
      const newMetaDescription = document.createElement("meta");
      newMetaDescription.setAttribute("name", "description");
      newMetaDescription.setAttribute("content", metaDescription);
      document.head.appendChild(newMetaDescription);
    } else {
      const firstTag = metaDescriptionTags[0];
      const extraTags = metaDescriptionTags.slice(1);
      clearTags(extraTags);
      firstTag.setAttribute("content", metaDescription);
    }
  }
  if (canonical) {
    const canonicalTags = Array.from(
      document.querySelectorAll("link[rel='canonical']"),
    );
    if (canonicalTags.length === 0) {
      const newCanonicalTag = document.createElement("link");
      newCanonicalTag.setAttribute("rel", "canonical");
      newCanonicalTag.setAttribute("href", canonical);
      document.head.appendChild(newCanonicalTag);
    } else {
      canonicalTags[0].setAttribute("href", canonical);
      canonicalTags.slice(1).forEach((tag) => {
        tag.remove();
      });
    }
  }
  if (pageIsNofollow !== undefined || pageIsNoindex !== undefined) {
    const robotsTags = Array.from(
      document.querySelectorAll('meta[name="robots"]'),
    );
    const robots = new Set();
    if (robotsTags) {
      robotsTags.forEach((tag) => {
        console.log("tag", tag.getAttribute("content"));
        const values = tag.getAttribute("content").split(",");
        values.forEach((value) => {
          robots.add(value.trim());
        });
        tag.remove();
      });
    }
    processRobotsDirectives({ pageIsNofollow, pageIsNoindex }, robots);
    const newRobotsTag = document.createElement("meta");
    newRobotsTag.setAttribute("name", "robots");
    newRobotsTag.setAttribute("content", Array.from(robots).sort().join(", "));
    document.head.appendChild(newRobotsTag);
  }
  if (link_context) {
    const filteredLinkOpportunities = filterExistingExactLinks(
      link_context,
      document.body.innerHTML,
    );
    filteredLinkOpportunities.forEach((opportunity) => {
      const { keyword, url } = opportunity;
      processLinkOpportunityInDOM(keyword, url);
    });
  }
  if (alt && Array.isArray(alt)) {
    const images = document.querySelectorAll("img");
    const normalizeProtocol = (url) => url.replace(/^https?:/, "");
    alt.forEach(({ target_url, alt_text }) => {
      for (const img of images) {
        if (normalizeProtocol(img.src) === normalizeProtocol(target_url)) {
          img.setAttribute("alt", alt_text);
          break;
        }
      }
    });
  }
  if (title || metaDescription || canonical) {
    const observer = new MutationObserver(() => {
      if (title) {
        if (document.title !== title) {
          document.title = title;
        }
      }
      if (metaDescription) {
        const metaDescTag = document.querySelector('meta[name="description"]');
        if (
          metaDescTag &&
          metaDescTag.getAttribute("content") !== metaDescription
        ) {
          metaDescTag.setAttribute("content", metaDescription);
        }
      }
      if (canonical) {
        const canonicalTag = document.querySelector("link[rel='canonical']");
        if (canonicalTag && canonicalTag.getAttribute("href") !== canonical) {
          canonicalTag.setAttribute("href", canonical);
        }
      }
    });
    observer.observe(document.querySelector("head"), {
      childList: true,
      subtree: true,
      attributes: true,
    });
  }
};

let patchApplied = false;
const applyPatch = () => {
  if (patchApplied) return;
  try {
    const currentUrl = window.location.href;
    const currentPatch = AHR_ALL_PATCHES[currentUrl];
    if (currentPatch) {
      processPatch(currentPatch);
    }
    patchApplied = true;
  } catch (error) {
    console.error("An error occured while patching", error.message);
  }
};
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", applyPatch, { once: true });
} else {
  applyPatch();
}
