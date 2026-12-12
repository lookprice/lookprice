import { useState, useEffect } from "react";
import { toast } from "sonner";
import { api } from "../../services/api";
import { normalizeDepartments, resolveDepartmentForTaxRate } from "../../data/posDevices";

export interface OkcCommandPayload {
  command: "SALE" | "PARTIAL_PAYMENT";
  items: any[];
  payments: Array<{ method: string; amount: number }>;
  totalAmount: number;
  tableNumber?: string | null;
  saleId?: number | null;
}

export interface RunOkcTransactionParams extends OkcCommandPayload {
  clientTxId?: string;
  onFiscalApproved: (fiscal: any, txId: string) => Promise<void>;
}

interface UsePosOkcBridgeOptions {
  storeId?: number;
  branding?: any;
  lang: string;
  isCafeRestaurant: boolean;
  horecaCloseMode: "optional_ask" | "always_okc" | "thermal_only";
  sendFiscalOnClose: boolean;
  setCompleting: (v: boolean) => void;
}

export const usePosOkcBridge = ({
  storeId,
  branding,
  lang,
  isCafeRestaurant,
  horecaCloseMode,
  sendFiscalOnClose,
  setCompleting,
}: UsePosOkcBridgeOptions) => {
  const [posStatus, setPosStatus] = useState<"idle" | "waiting" | "approved" | "failed">("idle");
  const [posMessage, setPosMessage] = useState("");
  const [posErrorCode, setPosErrorCode] = useState<string | null>(null);
  const [bridgeDetected, setBridgeDetected] = useState<boolean | null>(null);
  const [bridgeHealth, setBridgeHealth] = useState<any>(null);
  const [pendingPosRecovery, setPendingPosRecovery] = useState<{
    clientTxId: string;
    commandPayload: OkcCommandPayload;
    onFiscalApproved: (fiscal: any, clientTxId: string) => Promise<void>;
  } | null>(null);

  useEffect(() => {
    const checkBridge = async () => {
      try {
        const bridgeIp = branding?.pos_bridge_ip || "127.0.0.1";
        const bridgePort = branding?.pos_bridge_port || "1616";
        const [cloudStatus, localHealthRes] = await Promise.all([
          storeId ? api.getPosBridgeStatus(storeId).catch(() => null) : Promise.resolve(null),
          fetch(`http://${bridgeIp}:${bridgePort}/health`, {
            method: "GET",
            signal: AbortSignal.timeout(1200),
          })
            .then(async (r) => (r.ok ? await r.json().catch(() => ({ ok: true })) : null))
            .catch(() => null),
        ]);

        const agentOnline = Boolean(cloudStatus?.agent?.online || localHealthRes?.ok);
        setBridgeHealth(
          cloudStatus?.agent
            ? {
                ...cloudStatus.agent,
                online: agentOnline,
                simulated: Boolean(branding?.pos_bridge_settings?.allow_simulation && !agentOnline),
              }
            : localHealthRes?.ok
            ? {
                online: true,
                pcMode: true,
                paperOk: true,
                transport: "local_http",
              }
            : null
        );
        setBridgeDetected(agentOnline);
      } catch {
        setBridgeDetected(false);
        setBridgeHealth(null);
      }
    };

    if (branding?.pos_bridge_enabled || branding?.fiscal_active) {
      checkBridge();
      const interval = setInterval(checkBridge, 10000);
      return () => clearInterval(interval);
    } else {
      setBridgeDetected(null);
      setBridgeHealth(null);
    }
  }, [
    storeId,
    branding?.pos_bridge_enabled,
    branding?.fiscal_active,
    branding?.pos_bridge_ip,
    branding?.pos_bridge_port,
    branding?.pos_bridge_settings?.allow_simulation,
  ]);

  const getCardOkcMode = (): "integrated_eft_pos" | "fiscal_only_external_card" | "no_fiscal_on_card" => {
    const settings = branding?.pos_bridge_settings || {};
    if (settings.card_okc_mode) return settings.card_okc_mode;
    return settings.fiscal_on_card === false ? "no_fiscal_on_card" : "integrated_eft_pos";
  };

  const shouldExecuteOkcForPayments = (paymentsList: Array<{ method: string; amount: number }>) => {
    const fiscalOn = Boolean(branding?.fiscal_active || branding?.pos_bridge_enabled);
    if (!fiscalOn) return false;

    if (isCafeRestaurant) {
      if (horecaCloseMode === "thermal_only") return false;
      if (horecaCloseMode === "optional_ask" && !sendFiscalOnClose) return false;
    }

    const settings = branding?.pos_bridge_settings || {};
    const cardMode = getCardOkcMode();
    const hasCard = paymentsList.some((p) => p.method === "credit_card" || p.method === "card");
    const hasCash = paymentsList.some((p) => p.method === "cash");

    if (hasCard && cardMode !== "no_fiscal_on_card") return true;
    if (hasCash && settings.fiscal_on_cash !== false) return true;
    return false;
  };

  const runOkcTransaction = async ({
    clientTxId: existingTxId,
    command,
    items,
    payments,
    totalAmount,
    tableNumber = null,
    saleId = null,
    onFiscalApproved,
  }: RunOkcTransactionParams): Promise<boolean> => {
    const txId = existingTxId || `lp-${storeId || 0}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    if (!shouldExecuteOkcForPayments(payments)) {
      await onFiscalApproved(null, txId);
      return true;
    }

    const cardMode = getCardOkcMode();
    const settings = branding?.pos_bridge_settings || {};
    const effectivePayments = payments
      .filter((p) => {
        const isCard = p.method === "credit_card" || p.method === "card";
        if (isCard && cardMode === "no_fiscal_on_card") return false;
        if (!isCard && settings.fiscal_on_cash === false) return false;
        return true;
      })
      .map((p) => {
        const isCard = p.method === "credit_card" || p.method === "card";
        return {
          ...p,
          ...(isCard ? { fiscalOnly: cardMode === "fiscal_only_external_card" } : {}),
        };
      });

    if (effectivePayments.length === 0) {
      await onFiscalApproved(null, txId);
      return true;
    }

    const okcTotalAmount =
      Number(effectivePayments.reduce((s, p) => s + Number(p.amount || 0), 0).toFixed(2)) || totalAmount;

    const departments = normalizeDepartments(branding?.fiscal_departments);
    const mappedItems = (items || []).map((item: any) => {
      const vatRate =
        item.tax_rate !== undefined && item.tax_rate !== null
          ? Number(item.tax_rate)
          : Number(branding?.default_tax_rate ?? 20);
      const dept = resolveDepartmentForTaxRate(vatRate, departments, item.category || item.name);
      return {
        name: item.note ? `${item.name} (${item.note})` : item.name,
        quantity: Number(item.quantity || 1),
        price: parseFloat(item.price) || 0,
        tax_rate: dept.vatRate,
        deptId: dept.dept,
        barcode: item.barcode || "",
      };
    });

    const hasCardInOkc = effectivePayments.some((p) => p.method === "credit_card" || p.method === "card");
    setPosErrorCode(null);
    setPosStatus("waiting");
    setPosMessage(
      hasCardInOkc
        ? cardMode === "fiscal_only_external_card"
          ? lang === "tr"
            ? `Harici Banka POS tahsilatı — ÖKC cihazı sadece yazarkasa olarak (${okcTotalAmount.toFixed(2)} TL) Kredi Kartlı mali fiş kesiyor (kart beklenmiyor)...`
            : `External Bank POS mode — Printing fiscal receipt on cash register without card prompt (${okcTotalAmount.toFixed(2)})...`
          : lang === "tr"
          ? `ÖKC cihazına ${okcTotalAmount.toFixed(2)} TL tutar gönderildi. Kartı cihaza okutun / şifre bekleniyor...`
          : `Sent ${okcTotalAmount.toFixed(2)} to POS terminal. Please tap/insert card...`
        : lang === "tr"
        ? `ÖKC mali fiş kesiliyor (${okcTotalAmount.toFixed(2)} TL)...`
        : `Printing fiscal receipt (${okcTotalAmount.toFixed(2)})...`
    );

    const payload = {
      command,
      clientTxId: txId,
      items: mappedItems,
      payments: effectivePayments,
      totalAmount: okcTotalAmount,
      cardMode,
      currency: branding?.default_currency || "TRY",
      tableNumber,
      saleId,
      simulate: Boolean(branding?.pos_bridge_settings?.allow_simulation),
      deviceIp: branding?.fiscal_ip || "127.0.0.1",
      devicePort: Number(branding?.fiscal_port || 4444),
      timeoutMs: 25000,
    };

    let bridgeRes = await api.sendPosBridgeCommand(payload, storeId);

    // Fallback to direct localhost HTTP Edge Agent if cloud relay unreachable
    if ((!bridgeRes || bridgeRes.error_code === "BRIDGE_OFFLINE") && !branding?.pos_bridge_settings?.allow_simulation) {
      const bridgeIp = branding?.pos_bridge_ip || "127.0.0.1";
      const bridgePort = branding?.pos_bridge_port || "1616";
      try {
        const localRes = await fetch(`http://${bridgeIp}:${bridgePort}/pos/sale`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            amount: okcTotalAmount,
            ip: branding?.fiscal_ip,
            port: Number(branding?.fiscal_port || 4444),
            brand: branding?.fiscal_brand,
            terminalId: branding?.fiscal_terminal_id,
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (localRes.ok) {
          const localData = await localRes.json();
          if (localData?.success || localData?.status === "approved") {
            bridgeRes = {
              success: true,
              fiscal: localData.fiscal || {
                success: true,
                receiptNo: localData.receiptNo,
                zNo: localData.zNo,
                ekuNo: localData.ekuNo,
                authCode: localData.authCode,
                brand: branding?.fiscal_brand || "Hugin T300",
                terminal: branding?.fiscal_terminal_id || "LOCAL",
                clientTxId: txId,
              },
            };
          } else {
            bridgeRes = localData;
          }
        }
      } catch {
        // Keep original bridgeRes error
      }
    }

    if (!bridgeRes || bridgeRes.success !== true) {
      const errCode = bridgeRes?.error_code || "OKC_CONNECTION_ERROR";
      const errMsg =
        bridgeRes?.message ||
        bridgeRes?.error ||
        (isCafeRestaurant
          ? lang === "tr"
            ? "ÖKC cihazından onay alınamadı. Adisyon açık bırakıldı."
            : "POS terminal did not approve. Order kept open."
          : lang === "tr"
          ? "ÖKC cihazından onay alınamadı. Sepet korundu."
          : "POS terminal did not approve. Cart kept open.");
      setPendingPosRecovery({
        clientTxId: txId,
        commandPayload: { command, items, payments, totalAmount, tableNumber, saleId },
        onFiscalApproved,
      });
      setPosErrorCode(errCode);
      setPosStatus("failed");
      setPosMessage(errMsg);
      return false;
    }

    setPendingPosRecovery(null);
    setPosErrorCode(null);
    setPosStatus("approved");
    setPosMessage(
      lang === "tr"
        ? `Mali Onay Alındı! Fiş No: ${bridgeRes?.fiscal?.receiptNo || "OK"}`
        : `Fiscal Approved! Receipt: ${bridgeRes?.fiscal?.receiptNo || "OK"}`
    );
    await new Promise((resolve) => setTimeout(resolve, 450));

    await onFiscalApproved(bridgeRes.fiscal, txId);
    setPosStatus("idle");
    return true;
  };

  const handleRetryPosTx = async () => {
    if (!pendingPosRecovery) return;
    setCompleting(true);
    try {
      await runOkcTransaction({
        clientTxId: pendingPosRecovery.clientTxId,
        ...pendingPosRecovery.commandPayload,
        onFiscalApproved: pendingPosRecovery.onFiscalApproved,
      });
    } catch (err: any) {
      toast.error(err?.message || "Tekrar deneme başarısız.");
    } finally {
      setCompleting(false);
    }
  };

  const handleQueryLastPosTx = async () => {
    if (!pendingPosRecovery) return;
    setCompleting(true);
    setPosStatus("waiting");
    setPosMessage(
      lang === "tr"
        ? "Son işlem ÖKC cihazından sorgulanıyor (LAST_TX)..."
        : "Querying last transaction from POS (LAST_TX)..."
    );
    try {
      const res = await api.sendPosBridgeCommand(
        {
          command: "LAST_TX",
          clientTxId: pendingPosRecovery.clientTxId,
          deviceIp: branding?.fiscal_ip || "127.0.0.1",
          devicePort: Number(branding?.fiscal_port || 4444),
          timeoutMs: 15000,
        },
        storeId
      );

      if (res?.success && res?.fiscal) {
        setPosStatus("approved");
        setPosMessage(
          lang === "tr"
            ? `Son İşlem Kurtarıldı! Fiş No: ${res.fiscal.receiptNo}`
            : `Transaction Recovered! Receipt: ${res.fiscal.receiptNo}`
        );
        const recovery = pendingPosRecovery;
        setPendingPosRecovery(null);
        await new Promise((resolve) => setTimeout(resolve, 450));
        await recovery.onFiscalApproved(res.fiscal, recovery.clientTxId);
        setPosStatus("idle");
      } else {
        setPosErrorCode(res?.error_code || "LAST_TX_NOT_FOUND");
        setPosStatus("failed");
        setPosMessage(
          res?.message ||
            (lang === "tr"
              ? "ÖKC cihazında tamamlanmış bir fiş bulunamadı. Güvenle tekrar deneyebilirsiniz."
              : "No completed fiscal receipt found on POS.")
        );
      }
    } catch (err: any) {
      setPosStatus("failed");
      setPosMessage(err?.message || "Son işlem sorgulaması başarısız.");
    } finally {
      setCompleting(false);
    }
  };

  return {
    posStatus,
    setPosStatus,
    posMessage,
    posErrorCode,
    bridgeDetected,
    bridgeHealth,
    pendingPosRecovery,
    getCardOkcMode,
    runOkcTransaction,
    handleRetryPosTx,
    handleQueryLastPosTx,
  };
};
