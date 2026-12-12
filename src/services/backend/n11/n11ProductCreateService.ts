import axios from "axios";
import {
  N11Auth,
  N11ProductPayload,
  buildRestHeaders,
  resolveCategoryIdForProduct,
} from "./n11Client";
import { updatePriceAndStock } from "./n11StockAndOrdersService";

export interface N11SaveProductResult {
  success: boolean;
  n11Id?: string;
  groupId?: string | number;
  catalogId?: string | number;
  sellerNickname?: string;
  sellerStockCode?: string;
  title?: string;
  isLive?: boolean;
  n11Status?: string;
  taskId?: string | number;
  message?: string;
}

/**
 * Create or Save Product on N11 using the official N11 REST API (/ms/product/tasks/product-create)
 * with automatic task status verification and Slicer category adaptation
 */
export async function saveProduct(auth: N11Auth, product: N11ProductPayload): Promise<N11SaveProductResult> {
  const cleanAppKey = (auth.appKey || "").trim();
  const cleanAppSecret = (auth.appSecret || "").trim();
  if (!cleanAppKey || !cleanAppSecret) {
    return { success: false, message: "N11 AppKey veya AppSecret bilgisi eksik." };
  }

  const headers = buildRestHeaders(cleanAppKey, cleanAppSecret);

  const stockItem = product.stockItems?.[0] || {
    sellerStockCode: product.productSellerCode,
    quantity: 1,
    gtin: product.barcode,
  };

  const stockCode = (stockItem.sellerStockCode || product.productSellerCode || "").trim();
  const barcode = (product.barcode || stockItem.gtin || stockCode).trim();
  const formattedPrice = Number(Number(product.price || 0).toFixed(2));
  const quantity = Math.max(0, Math.floor(Number(stockItem.quantity || 0)));

  const validImages = (product.images || [])
    .filter((img) => typeof img === "string" && img.trim().startsWith("http"))
    .slice(0, 8)
    .map((url, idx) => ({
      url: url.trim(),
      order: idx + 1,
    }));

  if (validImages.length === 0) {
    validImages.push({
      url: "https://images.unsplash.com/photo-1526738549149-8e07eca6c147?w=800&q=80",
      order: 1,
    });
  }

  const currencyMap: Record<string, string> = {
    "1": "TL",
    "2": "USD",
    "3": "EUR",
    "TL": "TL",
    "TRY": "TL",
    "USD": "USD",
    "EUR": "EUR",
  };
  const currencyType = currencyMap[String(product.currencyType || "TL").toUpperCase()] || "TL";

  // Resolve Brand name from explicit product.brand, attributes, or title first word
  let resolvedBrand = String((product as any).brand || "").trim();
  if (!resolvedBrand && Array.isArray(product.attributes)) {
    const bAttr = product.attributes.find(
      (a: any) => String(a?.name || "").toLowerCase() === "marka" || String(a?.id || "") === "1"
    );
    if (bAttr) {
      resolvedBrand = String(bAttr.customValue || bAttr.value || "").trim();
    }
  }
  if (!resolvedBrand && product.title) {
    const firstToken = product.title.trim().split(/\s+/)[0] || "";
    if (firstToken.length >= 2 && !/^\d+$/.test(firstToken)) {
      resolvedBrand = firstToken;
    }
  }
  if (!resolvedBrand) {
    resolvedBrand = "Diğer";
  }

  // Fetch mandatory N11 attributes for the target category from N11 CDN API and populate Brand + mandatory fields
  const buildCompleteCategoryAttributes = async (catId: number): Promise<any[]> => {
    const attrMap = new Map<number, { id: number; valueId: number | null; customValue: string | null }>();

    // Preserve any valid caller-supplied numeric attribute IDs first
    if (Array.isArray(product.attributes)) {
      for (const a of product.attributes) {
        const numId = Number(a?.id);
        if (!isNaN(numId) && numId > 0 && (a.valueId || a.customValue || a.value)) {
          attrMap.set(numId, {
            id: numId,
            valueId: a.valueId ? Number(a.valueId) : null,
            customValue: a.valueId ? null : String(a.customValue || a.value || "").trim(),
          });
        }
      }
    }

    try {
      const attrRes = await axios.get(`https://api.n11.com/cdn/category/${catId}/attribute`, {
        headers,
        timeout: 8000,
      });

      const categoryAttributes: any[] = attrRes.data?.categoryAttributes || [];
      const normBrand = resolvedBrand.toLocaleLowerCase("tr-TR").trim();
      const titleLower = (product.title || "").toLocaleLowerCase("tr-TR");
      const namedCallerAttrs = Array.isArray(product.attributes)
        ? product.attributes.filter((a: any) => a?.name && (a?.customValue || a?.value))
        : [];

      const findCallerValueForAttr = (attrNameLower: string): string => {
        for (const ca of namedCallerAttrs) {
          const cn = String(ca.name || "").toLocaleLowerCase("tr-TR").trim();
          if (!cn) continue;
          if (cn === attrNameLower) return String(ca.customValue || ca.value || "").trim();
          if (attrNameLower.includes("renk") && (cn === "renk" || cn === "color")) return String(ca.customValue || ca.value || "").trim();
          if (attrNameLower.includes("garanti süresi") && (cn.includes("garanti süresi") || cn === "garantisuresi")) return String(ca.customValue || ca.value || "").trim();
          if (attrNameLower.includes("garanti tipi") && (cn.includes("garanti tipi") || cn === "garantitipi")) return String(ca.customValue || ca.value || "").trim();
          if ((attrNameLower.includes("menşei") || attrNameLower.includes("mensei")) && (cn.includes("menşei") || cn === "mensei")) return String(ca.customValue || ca.value || "").trim();
          if ((attrNameLower.includes("materyal") || attrNameLower.includes("malzeme")) && (cn.includes("materyal") || cn.includes("malzeme"))) return String(ca.customValue || ca.value || "").trim();
        }
        return "";
      };

      for (const catAttr of categoryAttributes) {
        const attrId = Number(catAttr.attributeId);
        if (!attrId || attrMap.has(attrId)) continue;

        const attrName = String(catAttr.attributeName || "").trim();
        const attrNameLower = attrName.toLocaleLowerCase("tr-TR");
        const isMandatory = Boolean(catAttr.isMandatory);
        const isCustomValue = Boolean(catAttr.isCustomValue);
        const values: Array<{ id: number; value: string }> = Array.isArray(catAttr.attributeValues)
          ? catAttr.attributeValues
          : [];

        // Always populate Marka (attributeId === 1 or name === "Marka")
        if (attrId === 1 || attrNameLower === "marka") {
          const exactBrand =
            values.find((v) => String(v.value || "").toLocaleLowerCase("tr-TR").trim() === normBrand) ||
            values.find((v) => String(v.value || "").toLowerCase().trim() === resolvedBrand.toLowerCase().trim());

          if (exactBrand) {
            attrMap.set(attrId, { id: attrId, valueId: Number(exactBrand.id), customValue: null });
          } else if (isCustomValue) {
            attrMap.set(attrId, { id: attrId, valueId: null, customValue: resolvedBrand });
          } else {
            const otherBrand = values.find((v) => /^diğer$/i.test(String(v.value || "").trim())) || values[0];
            if (otherBrand) {
              attrMap.set(attrId, { id: attrId, valueId: Number(otherBrand.id), customValue: null });
            }
          }
          continue;
        }

        // Match caller-supplied product attributes (Renk, Garanti Süresi, Garanti Tipi, Menşei, Materyal, etc.)
        const callerVal = findCallerValueForAttr(attrNameLower);
        if (callerVal) {
          const callerLower = callerVal.toLocaleLowerCase("tr-TR").trim();
          let matchedOpt = values.find((v) => String(v.value || "").toLocaleLowerCase("tr-TR").trim() === callerLower);
          if (!matchedOpt && attrNameLower.includes("garanti süresi")) {
            const months = parseInt(callerLower.replace(/[^0-9]/g, ""), 10);
            if (!isNaN(months)) {
              const years = Math.round(months / 12);
              matchedOpt = values.find((v) => {
                const vl = String(v.value || "").toLocaleLowerCase("tr-TR");
                return vl.includes(`${months} ay`) || (years > 0 && vl.includes(`${years} yıl`));
              });
            }
          }
          if (!matchedOpt && (attrNameLower.includes("menşei") || attrNameLower.includes("mensei"))) {
            if (callerLower === "tr" || callerLower.includes("türk")) {
              matchedOpt = values.find((v) => /türkiye|^tr$/i.test(String(v.value || "").trim()));
            } else if (callerLower === "cn" || callerLower.includes("çin")) {
              matchedOpt = values.find((v) => /çin|^cn$/i.test(String(v.value || "").trim()));
            }
          }
          if (!matchedOpt) {
            matchedOpt = values.find((v) => {
              const vl = String(v.value || "").toLocaleLowerCase("tr-TR").trim();
              return vl.includes(callerLower) || callerLower.includes(vl);
            });
          }
          if (matchedOpt) {
            attrMap.set(attrId, { id: attrId, valueId: Number(matchedOpt.id), customValue: null });
            continue;
          } else if (isCustomValue) {
            attrMap.set(attrId, { id: attrId, valueId: null, customValue: callerVal.substring(0, 40) });
            continue;
          }
        }

        if (!isMandatory) continue;

        // Smart matching for mandatory attributes
        if (attrNameLower === "model" || attrId === 425) {
          if (isCustomValue) {
            attrMap.set(attrId, {
              id: attrId,
              valueId: null,
              customValue: (stockCode || product.title || "Standart").substring(0, 40),
            });
            continue;
          }
        }

        if (attrNameLower === "renk" || attrId === 429) {
          const colorMatch = values.find((v) => {
            const vl = String(v.value || "").toLocaleLowerCase("tr-TR").trim();
            return vl.length >= 3 && titleLower.includes(vl);
          });
          if (colorMatch) {
            attrMap.set(attrId, { id: attrId, valueId: Number(colorMatch.id), customValue: null });
            continue;
          }
          if (isCustomValue) {
            attrMap.set(attrId, { id: attrId, valueId: null, customValue: callerVal || "Siyah" });
            continue;
          }
        }

        if (attrNameLower === "seçenekler" || attrId === 6369) {
          if (isCustomValue) {
            attrMap.set(attrId, { id: attrId, valueId: null, customValue: "Standart" });
            continue;
          }
        }

        // Check if any allowed value appears in the product title
        const valueInTitle = values.find((v) => {
          const vl = String(v.value || "").toLocaleLowerCase("tr-TR").trim();
          return vl.length >= 2 && vl !== "diğer" && vl !== "var" && vl !== "yok" && titleLower.includes(vl);
        });
        if (valueInTitle) {
          attrMap.set(attrId, { id: attrId, valueId: Number(valueInTitle.id), customValue: null });
          continue;
        }

        // Fallback to "Diğer", "Belirtilmemiş", "Standart", "2 Yıl", etc.
        const safeFallback =
          values.find((v) => /^diğer$/i.test(String(v.value || "").trim())) ||
          values.find((v) => /diğer|belirtilmemiş|standart|resmi distribütör|ithalatçı|var|yok/i.test(String(v.value || ""))) ||
          values[0];

        if (safeFallback) {
          attrMap.set(attrId, { id: attrId, valueId: Number(safeFallback.id), customValue: null });
        } else if (isCustomValue) {
          attrMap.set(attrId, { id: attrId, valueId: null, customValue: "Standart" });
        }
      }
    } catch {
      if (!attrMap.has(1)) {
        attrMap.set(1, { id: 1, valueId: null, customValue: resolvedBrand });
      }
    }

    if (!attrMap.has(1)) {
      attrMap.set(1, { id: 1, valueId: null, customValue: resolvedBrand });
    }

    return Array.from(attrMap.values());
  };

  const executeRestCreate = async (catId: number, includeMainId: boolean) => {
    const resolvedAttributes = await buildCompleteCategoryAttributes(catId);
    const skuObj: any = {
      stockCode,
      barcode,
      title: (product.title || "").substring(0, 65),
      description: product.description ? `<p>${product.description}</p>` : `<p>${product.title}</p>`,
      categoryId: catId,
      currencyType,
      listPrice: formattedPrice,
      salePrice: formattedPrice,
      quantity,
      preparingDay: Number(product.preparingDay || 1),
      shipmentTemplate: product.shipmentTemplate || "alici",
      vatRate: Number(product.vatRate ?? 20),
      images: validImages,
      attributes: resolvedAttributes,
    };

    if (includeMainId) {
      skuObj.productMainId = product.productMainId || `GRP-${stockCode}`;
    }

    const createRes = await axios.post(
      "https://api.n11.com/ms/product/tasks/product-create",
      {
        payload: {
          integrator: "LookPrice",
          skus: [skuObj],
        },
      },
      { headers, timeout: 15000 }
    );

    const taskId = createRes.data?.id;
    if (!taskId) {
      return {
        status: "FAIL",
        reasons: [createRes.data?.errorMessage || "N11 görev ID'si alınamadı."],
        sku: null,
        taskId: null,
      };
    }

    // Poll task-details up to 3 times (total ~4.5s) to get immediate N11 Product ID or validation reason
    for (let attempt = 0; attempt < 3; attempt++) {
      await new Promise((r) => setTimeout(r, 1500));
      try {
        const tdRes = await axios.post(
          "https://api.n11.com/ms/product/task-details/page-query",
          {
            taskId,
            pageable: { page: 0, size: 10 },
          },
          { headers, timeout: 10000 }
        );

        const taskStatus = tdRes.data?.status;
        const skuContent = tdRes.data?.skus?.content?.[0];
        const reasons: string[] = skuContent?.reasons || skuContent?.sku?.reasons || [];
        const isStillQueued =
          taskStatus === "IN_QUEUE" ||
          reasons.some((r) => /işlenmeye alındı|kuyruğa alındı/i.test(String(r)));

        if (!isStillQueued && taskStatus === "PROCESSED" && skuContent) {
          return {
            status: skuContent.status,
            reasons,
            sku: skuContent.sku || null,
            taskId,
          };
        }
        if (taskStatus === "PROCESSED" && !skuContent) {
          break;
        }
      } catch {
        // Ignore transient poll error
      }
    }

    return {
      status: "IN_QUEUE",
      reasons: ["Ürün N11 katalog kuyruğuna alındı."],
      sku: null,
      taskId,
    };
  };

  try {
    // 0. Pre-check if this product already exists in seller's N11 catalog (by stockCode or barcode)
    try {
      let existingItem: any = null;
      if (stockCode) {
        const qByCode = await axios
          .get(`https://api.n11.com/ms/product-query?page=0&size=20&stockCode=${encodeURIComponent(stockCode)}`, {
            headers,
            timeout: 8000,
          })
          .catch(() => null);
        const codeItems = qByCode?.data?.content || [];
        existingItem =
          codeItems.find((it: any) => it.status === "Active") ||
          codeItems.find((it: any) => String(it.stockCode || "").toLowerCase() === stockCode.toLowerCase());
      }
      if (!existingItem && barcode && !barcode.startsWith("20") && barcode.length >= 8) {
        const qByBc = await axios
          .get(`https://api.n11.com/ms/product-query?page=0&size=20&barcode=${encodeURIComponent(barcode)}`, {
            headers,
            timeout: 8000,
          })
          .catch(() => null);
        const bcItems = qByBc?.data?.content || [];
        existingItem =
          bcItems.find((it: any) => it.status === "Active") ||
          bcItems.find((it: any) => String(it.barcode || "").toLowerCase() === barcode.toLowerCase());
      }

      if (existingItem && existingItem.n11ProductId && existingItem.status !== "CatalogRejected" && existingItem.status !== "Rejected") {
        const realStockCode = String(existingItem.stockCode || stockCode).trim();
        await updatePriceAndStock(auth, realStockCode, formattedPrice, quantity).catch(() => null);
        const isCurrentlyActive = existingItem.status === "Active" && quantity > 0;
        return {
          success: true,
          n11Id: String(existingItem.n11ProductId),
          groupId: existingItem.groupId || undefined,
          catalogId: existingItem.catalogId || undefined,
          sellerNickname: existingItem.sellerNickname || undefined,
          sellerStockCode: realStockCode,
          title: existingItem.title || product.title,
          isLive: isCurrentlyActive,
          n11Status: existingItem.status,
          message: isCurrentlyActive
            ? "Ürün N11 mağazanızda aktif satışta; fiyat ve stok bilgisi anlık güncellendi."
            : "Ürün N11 katalog onay kuyruğunda (InApproval); fiyat ve stok bilgisi güncellendi.",
        };
      }
    } catch {
      // Ignore pre-check error and proceed with product-create
    }

    let targetCatId = resolveCategoryIdForProduct(
      product.title,
      product.categoryName,
      product.subCategoryName,
      product.category?.id
    );
    let attemptResult = await executeRestCreate(targetCatId, true);

    // Check if N11 returned a specific category requirement or Slicer requirement
    if (attemptResult.status === "FAIL") {
      const joinedReasons = (attemptResult.reasons || []).join(" ");
      const catMatch = joinedReasons.match(/(\d{5,9})\s*id\s*li/i);
      if (catMatch && Number(catMatch[1]) !== targetCatId) {
        targetCatId = Number(catMatch[1]);
      }

      if (/mainId\s*girilmemelidir|Slicer\s*False/i.test(joinedReasons)) {
        attemptResult = await executeRestCreate(targetCatId, false);
      } else if (catMatch) {
        attemptResult = await executeRestCreate(targetCatId, true);
      } else if (/Marka ve Kategori id değerlerini doğru girdiğinizi kontrol edin/i.test(joinedReasons) && targetCatId !== 1000212) {
        targetCatId = 1000212;
        attemptResult = await executeRestCreate(targetCatId, false);
      }

      // If N11 states the seller stock code or catalog item is already registered under this seller account, update its price & stock and query real status
      const updatedReasons = (attemptResult.reasons || []).join(" ");
      if (
        attemptResult.status === "FAIL" &&
        /seller stock code tarafınızdan kullanılmaktadır|ürün listenizde mevcuttur/i.test(updatedReasons)
      ) {
        await updatePriceAndStock(auth, stockCode, formattedPrice, quantity).catch(() => null);
        let queriedItem: any = null;
        try {
          const qRes = await axios.get(
            `https://api.n11.com/ms/product-query?page=0&size=10&stockCode=${encodeURIComponent(stockCode)}`,
            { headers, timeout: 8000 }
          );
          const qList = qRes.data?.content || [];
          queriedItem = qList.find((it: any) => it.status === "Active") || qList[0] || null;
        } catch {}

        const existingIdMatch = updatedReasons.match(/(\d{6,12})\s*nolu\s*katalog\s*id/i);
        const resolvedExistingId = queriedItem?.n11ProductId
          ? String(queriedItem.n11ProductId)
          : attemptResult.sku?.n11ProductId
          ? String(attemptResult.sku.n11ProductId)
          : existingIdMatch
          ? existingIdMatch[1]
          : stockCode;

        const itemStatus = queriedItem?.status || "InApproval";
        const isLiveNow = itemStatus === "Active" && quantity > 0;

        return {
          success: true,
          n11Id: resolvedExistingId,
          groupId: queriedItem?.groupId || attemptResult.sku?.groupId,
          catalogId: queriedItem?.catalogId || undefined,
          sellerNickname: queriedItem?.sellerNickname || attemptResult.sku?.sellerNickname,
          sellerStockCode: queriedItem?.stockCode || stockCode,
          title: queriedItem?.title || product.title,
          isLive: isLiveNow,
          n11Status: itemStatus,
          taskId: attemptResult.taskId || undefined,
          message: isLiveNow
            ? "Ürün N11 kataloğunuzda aktif kayıtlı; fiyat ve stok bilgisi güncellendi."
            : "Ürün N11 katalog onay kuyruğunda (Onay Bekliyor); fiyat ve stok bilgisi güncellendi.",
        };
      }
    }

    if (attemptResult.status === "FAIL") {
      return {
        success: false,
        taskId: attemptResult.taskId || undefined,
        message: (attemptResult.reasons || []).join(" | ") || "Ürün N11 tarafından reddedildi.",
      };
    }

    // Query N11 product-query by stockCode to inspect the created product's actual approval status (Active vs InApproval)
    let createdItem: any = null;
    try {
      const qRes = await axios.get(
        `https://api.n11.com/ms/product-query?page=0&size=10&stockCode=${encodeURIComponent(stockCode)}`,
        { headers, timeout: 8000 }
      );
      const qList = qRes.data?.content || [];
      createdItem = qList.find((it: any) => it.status === "Active") || qList[0] || null;
    } catch {}

    const n11ProductId = createdItem?.n11ProductId
      ? String(createdItem.n11ProductId)
      : attemptResult.sku?.n11ProductId
      ? String(attemptResult.sku.n11ProductId)
      : String(attemptResult.taskId || stockCode);

    const finalStatus = createdItem?.status || "InApproval";
    const isLive = finalStatus === "Active" && quantity > 0;

    return {
      success: true,
      n11Id: n11ProductId,
      groupId: createdItem?.groupId || attemptResult.sku?.groupId,
      catalogId: createdItem?.catalogId || undefined,
      sellerNickname: createdItem?.sellerNickname || attemptResult.sku?.sellerNickname,
      sellerStockCode: createdItem?.stockCode || stockCode,
      title: createdItem?.title || product.title,
      isLive,
      n11Status: finalStatus,
      taskId: attemptResult.taskId || undefined,
      message: isLive
        ? "Ürün N11 kataloğunda onaylandı ve canlı satışa açıldı!"
        : (attemptResult.reasons || [])[0] || "Ürün N11 katalog onay kuyruğuna (InApproval) alındı. N11 katalog kontrolü tamamlandığında otomatik satışa açılacaktır.",
    };
  } catch (err: any) {
    const apiErrMsg =
      err.response?.data?.errorMessage ||
      err.response?.data?.reasons?.join?.(" | ") ||
      err.message ||
      "N11 API bağlantı hatası";
    return {
      success: false,
      message: apiErrMsg,
    };
  }
}
