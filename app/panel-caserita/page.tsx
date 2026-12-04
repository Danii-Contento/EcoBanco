"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { compressImageToWebP } from "@/app/lib/imageCompressor";
import {
  COMMUNITY_COPY,
  normalizeDeliveryStatusKey,
  sanitizeUserError,
  translateBackendMessage,
} from "@/app/lib/friendlyCopy";
import {
  disconnectProfileSession,
  isPageReloadNavigation,
  purgeClientSessionStorage,
  useDisconnectOnPageUnload,
} from "@/app/lib/useDisconnectOnReload";
import { CaseritaOrdersTab } from "@/app/components/caserita/CaseritaOrdersTab";
import { CaseritaStoreTab } from "@/app/components/caserita/CaseritaStoreTab";
import { QuickProductModal } from "@/app/components/caserita/QuickProductModal";
import { CommunityLedgerCard } from "@/app/components/CommunityLedgerCard";
import { BusinessValuationModule } from "@/app/components/BusinessValuationModule";
import {
  BankQrRechargeModal,
  QrCreditedEvent,
  QrPurpose,
} from "@/app/components/BankQrRechargeModal";
import { ThemeToggleSetting } from "@/app/components/ThemeToggleSetting";
import {
  Delivery,
  MerchantPlanTier,
  Order,
  Product,
  StorageBucket,
  User,
} from "@/app/types/ecobanco";

type AuthStatus = "checking" | "unauthenticated" | "authenticated";

export default function PanelCaseritaPage() {
  const router = useRouter();

  const [authStatus, setAuthStatus] = useState<AuthStatus>("checking");
  const [merchant, setMerchant] = useState<User | null>(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState<boolean>(false);
  const [qrModalPurpose, setQrModalPurpose] = useState<QrPurpose>("fiat_topup");
  const [qrModalAmountBs, setQrModalAmountBs] = useState<number>(50);
  const disconnectPromiseRef = useRef<Promise<void> | null>(null);
  const hasInitializedRef = useRef<boolean>(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  const [isTogglingOpen, setIsTogglingOpen] = useState<boolean>(false);
  const [pickupBusyId, setPickupBusyId] = useState<string | null>(null);

  // Modo de acceso
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState<boolean>(false);
  const [authBusyText, setAuthBusyText] = useState<string>(
    "Abriendo tu puesto..."
  );

  // Campos de Ingreso
  const [loginIdentifier, setLoginIdentifier] = useState<string>("");
  const [loginPhone, setLoginPhone] = useState<string>("");
  const [loginPin, setLoginPin] = useState<string>("");

  // Campos de Registro
  const [regOwnerName, setRegOwnerName] = useState<string>("");
  const [regStoreName, setRegStoreName] = useState<string>("");
  const [regPhone, setRegPhone] = useState<string>("");
  const [regPin, setRegPin] = useState<string>("");

  // Vistas y pestañas
  const [activeView, setActiveView] = useState<"principal" | "configuracion">(
    "principal"
  );
  const [caseritaTab, setCaseritaTab] = useState<
    "pedidos" | "puesto" | "valoracion"
  >("puesto");

  // Estados de Configuración
  const [cfgStoreName, setCfgStoreName] = useState<string>("");
  const [cfgPassword, setCfgPassword] = useState<string>("");
  const [cfgStoreDescription, setCfgStoreDescription] = useState<string>("");
  const [cfgAddress, setCfgAddress] = useState<string>("");
  const [cfgSchedule, setCfgSchedule] = useState<string>("");
  const [cfgAvatarUrl, setCfgAvatarUrl] = useState<string>("");
  const [cfgBankQrUrl, setCfgBankQrUrl] = useState<string>("");
  const [cfgMessage, setCfgMessage] = useState<string | null>(null);
  const [cfgError, setCfgError] = useState<string | null>(null);
  const [isSavingConfig, setIsSavingConfig] = useState<boolean>(false);
  const [upgradingPlan, setUpgradingPlan] = useState<string | null>(null);

  // Modal de Alta / Edición de Producto
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [productStep, setProductStep] = useState<"edit" | "preview">("edit");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [name, setName] = useState<string>("");
  const [priceMotes, setPriceMotes] = useState<string>("");
  const [imageUrl, setImageUrl] = useState<string>("");
  const [lastCompressedKb, setLastCompressedKb] = useState<number | null>(null);
  const [productError, setProductError] = useState<string | null>(null);
  const [isSubmittingProduct, setIsSubmittingProduct] =
    useState<boolean>(false);
  const [uploadingBucket, setUploadingBucket] = useState<StorageBucket | null>(
    null
  );
  const priceInputRef = useRef<HTMLInputElement | null>(null);

  const syncConfigFields = useCallback((mer: User) => {
    setCfgStoreName(mer.storeName || "");
    setCfgPassword("");
    setCfgStoreDescription(mer.storeDescription || "");
    setCfgAddress(mer.address || "");
    setCfgSchedule(mer.schedule || "");
    setCfgAvatarUrl(mer.avatarUrl || "");
    setCfgBankQrUrl(mer.bankQrUrl || "");
  }, []);

  const resetToLoginState = useCallback(() => {
    purgeClientSessionStorage();
    setMerchant(null);
    setProducts([]);
    setDeliveries([]);
    setOrders([]);
    setCfgMessage(null);
    setCfgError(null);
    setProductError(null);
    setActiveView("principal");
    setCaseritaTab("puesto");
    setAuthTab("login");
    setAuthStatus("unauthenticated");
  }, []);

  const loadProtectedMerchantData = useCallback(async () => {
    try {
      setIsLoadingData(true);
      const [prodRes, delRes] = await Promise.all([
        fetch("/api/products?includeClosed=true", { cache: "no-store" }),
        fetch("/api/deliveries", { cache: "no-store" }),
      ]);

      if (prodRes.status === 401 || delRes.status === 401) {
        resetToLoginState();
        return;
      }

      const [prodData, delData] = await Promise.all([
        prodRes.json(),
        delRes.json(),
      ]);

      if (prodRes.ok) {
        setProducts(prodData.products || []);
      }
      if (delRes.ok) {
        setDeliveries(delData.deliveries || []);
        setOrders(delData.orders || []);
      }
    } catch {
      setCfgError(COMMUNITY_COPY.defaultError);
    } finally {
      setIsLoadingData(false);
    }
  }, [resetToLoginState]);

  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;

    let active = true;
    async function init() {
      const forceLogin =
        typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("login") === "1";

      if (forceLogin || isPageReloadNavigation()) {
        if (forceLogin && typeof window !== "undefined") {
          window.history.replaceState(null, "", "/panel-caserita");
        }
        if (active) {
          resetToLoginState();
        }
        const disconnectTask = disconnectProfileSession("merchant_logout");
        disconnectPromiseRef.current = disconnectTask;
        await disconnectTask;
        if (disconnectPromiseRef.current === disconnectTask) {
          disconnectPromiseRef.current = null;
        }
        return;
      }

      try {
        const userRes = await fetch("/api/users", { cache: "no-store" });
        const userData = await userRes.json();
        if (!active) return;

        if (userRes.ok && userData.merchant?.isLoggedIn) {
          setMerchant(userData.merchant);
          syncConfigFields(userData.merchant);
          setAuthStatus("authenticated");
          await loadProtectedMerchantData();
        } else {
          resetToLoginState();
        }
      } catch {
        if (active) {
          resetToLoginState();
        }
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [loadProtectedMerchantData, resetToLoginState, syncConfigFields]);

  useDisconnectOnPageUnload(
    authStatus === "authenticated" && Boolean(merchant?.isLoggedIn),
    "merchant_logout"
  );

  const uploadToBucket = async (
    bucket: StorageBucket,
    file: File,
    onUploaded: (publicUrl: string) => void | Promise<void>
  ) => {
    try {
      setUploadingBucket(bucket);
      const compressed = await compressImageToWebP(file, {
        maxDimension: 1080,
        maxBytes: 80 * 1024,
      });
      if (bucket === "product-images") {
        setLastCompressedKb(
          Math.max(1, Math.round(compressed.sizeBytes / 1024))
        );
      }
      const res = await fetch("/api/storage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bucket,
          dataUrl: compressed.dataUrl,
          ownerId: merchant?.id || "ecobanco",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg = sanitizeUserError(data.error);
        if (bucket === "product-images") {
          setProductError(errMsg);
        } else {
          setCfgError(errMsg);
        }
        return;
      }
      await onUploaded(data.publicUrl);
    } catch (err) {
      const fallbackErr = sanitizeUserError(err);
      if (bucket === "product-images") {
        setProductError(fallbackErr);
      } else {
        setCfgError(fallbackErr);
      }
    } finally {
      setUploadingBucket(null);
    }
  };

  const handleQuickAvatarUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    await uploadToBucket("avatars", file, async (publicUrl) => {
      setCfgAvatarUrl(publicUrl);
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "merchant_update_settings",
          avatarUrl: publicUrl,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMerchant(data.merchant);
        if (data.products) setProducts(data.products);
      }
    });
  };

  const handleBankQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    await uploadToBucket("qr-bancarios", file, async (publicUrl) => {
      setCfgBankQrUrl(publicUrl);
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "merchant_update_settings",
          bankQrUrl: publicUrl,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMerchant(data.merchant);
        setCfgMessage(
          "Tu QR Simple bancario quedó guardado y listo para cobrar directo."
        );
      }
    });
  };

  const handleToggleStoreOpen = async () => {
    if (!merchant) return;
    const nextIsOpen = !(merchant.isOpen !== false);
    try {
      setIsTogglingOpen(true);
      setCfgError(null);
      setCfgMessage(null);
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "merchant_toggle_open",
          isOpen: nextIsOpen,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCfgError(sanitizeUserError(data.error));
        return;
      }
      setMerchant(data.merchant);
      if (data.products) setProducts(data.products);
      setCfgMessage(
        nextIsOpen
          ? "🟢 Tu puesto ahora está ABIERTO y visible en el Mercado del Barrio."
          : "🔴 Tu puesto ahora está CERRADO. No aparecerá en el mercado hasta que lo abras."
      );
    } catch (err) {
      setCfgError(sanitizeUserError(err));
    } finally {
      setIsTogglingOpen(false);
    }
  };

  const handleMerchantLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const cleanId = loginIdentifier.trim();
    const cleanPhone = loginPhone.replace(/\s+/g, "").trim();
    const cleanPin = loginPin.replace(/\D/g, "").slice(0, 4);

    if (!cleanId && !cleanPhone) {
      setAuthError("Escribe tu nombre, negocio o número de WhatsApp.");
      return;
    }

    if (!cleanPhone && cleanPin.length !== 4) {
      setAuthError(
        "Ingresa tu número de WhatsApp o tu clave secreta de 4 números."
      );
      return;
    }

    const effectiveIdentifier = cleanId || cleanPhone;
    const phoneParam = cleanPhone || undefined;

    setIsSubmittingAuth(true);
    setAuthBusyText("Abriendo tu puesto...");

    try {
      if (disconnectPromiseRef.current) {
        await disconnectPromiseRef.current;
      }

      const completeLoginSuccess = async (
        loggedMerchant: User,
        message?: string
      ) => {
        setMerchant(loggedMerchant);
        syncConfigFields(loggedMerchant);
        setAuthStatus("authenticated");
        if (message) {
          setCfgMessage(message);
        }
        setLoginIdentifier("");
        setLoginPhone("");
        setLoginPin("");
        await loadProtectedMerchantData();
      };

      if (cleanPin.length === 4) {
        const pinRes = await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "merchant_login",
            identifier: effectiveIdentifier,
            phone: phoneParam,
            password: cleanPin,
          }),
        });
        const pinData = await pinRes.json();

        if (pinRes.ok && pinData.merchant) {
          await completeLoginSuccess(pinData.merchant);
          return;
        }

        if (cleanPhone) {
          const phoneRes = await fetch("/api/users", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "merchant_login",
              identifier: effectiveIdentifier,
              phone: phoneParam,
              password: cleanPhone,
            }),
          });
          const phoneData = await phoneRes.json();
          if (phoneRes.ok && phoneData.merchant) {
            let finalMerchant: User = phoneData.merchant;
            const savePinRes = await fetch("/api/users", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "merchant_update_settings",
                password: cleanPin,
              }),
            });
            if (savePinRes.ok) {
              const savedData = await savePinRes.json();
              if (savedData.merchant) {
                finalMerchant = savedData.merchant;
              }
            }
            await completeLoginSuccess(
              finalMerchant,
              "¡Bienvenida! Guardamos tu clave secreta de 4 números."
            );
            return;
          }
          setAuthError(sanitizeUserError(phoneData.error));
          return;
        }

        setAuthError(sanitizeUserError(pinData.error));
        return;
      }

      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "merchant_login",
          identifier: effectiveIdentifier,
          phone: phoneParam,
          password: cleanPhone,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.merchant) {
        setAuthError(sanitizeUserError(data.error));
        return;
      }

      await completeLoginSuccess(data.merchant);
    } catch (err) {
      setAuthError(sanitizeUserError(err));
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleMerchantRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const cleanPin = regPin.replace(/\D/g, "").slice(0, 4);
    if (cleanPin.length !== 4) {
      setAuthError(
        "Crea tu clave secreta de 4 números para proteger tu puesto."
      );
      return;
    }

    setIsSubmittingAuth(true);
    setAuthBusyText("Guardando tu puesto...");

    try {
      if (disconnectPromiseRef.current) {
        await disconnectPromiseRef.current;
      }

      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "merchant_register",
          ownerName: regOwnerName,
          storeName: regStoreName,
          phone: regPhone,
          password: cleanPin,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.merchant) {
        setAuthError(sanitizeUserError(data.error));
        return;
      }

      const createdMerchant: User = data.merchant;
      setMerchant(createdMerchant);
      syncConfigFields(createdMerchant);
      setAuthStatus("authenticated");
      setRegOwnerName("");
      setRegStoreName("");
      setRegPhone("");
      setRegPin("");
      await loadProtectedMerchantData();
    } catch (err) {
      setAuthError(sanitizeUserError(err));
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleMerchantLogout = async (redirectHome = false) => {
    await disconnectProfileSession(
      redirectHome ? "logout_all" : "merchant_logout"
    );
    resetToLoginState();
    if (redirectHome) {
      router.push("/");
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingConfig(true);
    setCfgMessage(null);
    setCfgError(null);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "merchant_update_settings",
          storeName: cfgStoreName,
          password: cfgPassword || undefined,
          storeDescription: cfgStoreDescription,
          address: cfgAddress,
          schedule: cfgSchedule,
          avatarUrl: cfgAvatarUrl,
          bankQrUrl: cfgBankQrUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCfgError(sanitizeUserError(data.error));
        return;
      }
      setMerchant(data.merchant);
      if (data.products) setProducts(data.products);
      setCfgPassword("");
      setCfgMessage("Cambios guardados correctamente.");
    } catch (err) {
      setCfgError(sanitizeUserError(err));
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleUpgradePlan = async (plan: "impulso" | "aliado_pro") => {
    const costBs = plan === "aliado_pro" ? 95 : 45;
    setCfgError(null);
    setCfgMessage(null);

    if (Number(merchant?.fiatBs ?? 0) < costBs) {
      setQrModalPurpose(
        plan === "aliado_pro" ? "merchant_aliado_pro" : "merchant_impulso"
      );
      setQrModalAmountBs(costBs);
      setIsQrModalOpen(true);
      return;
    }

    try {
      setUpgradingPlan(plan);
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "merchant_upgrade_subscription",
          plan,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCfgError(sanitizeUserError(data.error));
        return;
      }
      setMerchant(data.merchant);
      syncConfigFields(data.merchant);
      setCfgMessage(
        translateBackendMessage(data.message) ||
          "¡Plan actualizado con éxito!"
      );
    } catch (err) {
      setCfgError(sanitizeUserError(err));
    } finally {
      setUpgradingPlan(null);
    }
  };

  const handleConfirmPickup = async (deliveryId: string, pin: string) => {
    try {
      setPickupBusyId(deliveryId);
      setCfgError(null);
      setCfgMessage(null);

      const res = await fetch("/api/deliveries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "merchant_confirm_pickup",
          deliveryId,
          pin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCfgError(sanitizeUserError(data.error));
        return;
      }
      if (data.merchant) setMerchant(data.merchant);
      if (data.deliveries) setDeliveries(data.deliveries);
      if (data.orders) setOrders(data.orders);
      setCfgMessage(
        translateBackendMessage(data.message) ||
          "¡Retiro en puesto confirmado!"
      );
    } catch (err) {
      setCfgError(sanitizeUserError(err));
    } finally {
      setPickupBusyId(null);
    }
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setName("");
    setPriceMotes("");
    setImageUrl("");
    setLastCompressedKb(null);
    setProductError(null);
    setProductStep("edit");
    setIsModalOpen(true);
  };

  const openEditModal = (item: Product) => {
    setEditingProduct(item);
    setName(item.name);
    setPriceMotes(String(Math.round(item.priceMotes)));
    setImageUrl(item.imageUrl || "");
    setLastCompressedKb(null);
    setProductError(null);
    setProductStep("edit");
    setIsModalOpen(true);
  };

  const handleContinueToPreview = (e: React.FormEvent) => {
    e.preventDefault();
    setProductError(null);

    if (!imageUrl) {
      setProductError("Primero sube una foto real de tu producto.");
      return;
    }
    if (!name.trim()) {
      setProductError("Escribe el nombre del producto.");
      return;
    }
    if (!priceMotes || Number(priceMotes) <= 0) {
      setProductError("Ingresa un precio válido en Bolivianos (Bs).");
      return;
    }

    setProductStep("preview");
  };

  const handleCorrectPrice = () => {
    setProductStep("edit");
    setTimeout(() => {
      priceInputRef.current?.focus();
      priceInputRef.current?.select();
    }, 80);
  };

  const handleConfirmPublishProduct = async () => {
    setProductError(null);
    const resolvedPrice = Math.round(Number(priceMotes));
    const resolvedDescription =
      editingProduct?.description?.trim() ||
      `${name.trim()} — Producto fresco de ${
        merchant?.storeName || "tu caserita del barrio"
      }.`;

    try {
      setIsSubmittingProduct(true);
      if (editingProduct) {
        const res = await fetch("/api/products", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingProduct.id,
            name: name.trim(),
            priceMotes: resolvedPrice,
            description: resolvedDescription,
            imageUrl,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setProductError(sanitizeUserError(data.error));
          setProductStep("edit");
          return;
        }
        setProducts(data.products);
      } else {
        const res = await fetch("/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            priceMotes: resolvedPrice,
            description: resolvedDescription,
            imageUrl,
            sellerName: merchant?.storeName || "",
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setProductError(sanitizeUserError(data.error));
          setProductStep("edit");
          return;
        }
        setProducts(data.products);
      }
      setIsModalOpen(false);
      setCfgMessage(
        editingProduct
          ? "Producto actualizado en tu puesto."
          : "¡Producto publicado en tu puesto!"
      );
    } catch (err) {
      setProductError(sanitizeUserError(err));
      setProductStep("edit");
    } finally {
      setIsSubmittingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      setProducts(data.products);
    }
  };

  const myProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.sellerId === merchant?.id ||
          p.sellerName.toLowerCase() === merchant?.storeName?.toLowerCase()
      ),
    [products, merchant?.id, merchant?.storeName]
  );

  const myDeliveries = useMemo(
    () =>
      deliveries.filter(
        (d) =>
          d.seller_id === merchant?.id ||
          (d.seller_name || "").toLowerCase() ===
            (merchant?.storeName || "").toLowerCase()
      ),
    [deliveries, merchant?.id, merchant?.storeName]
  );

  const orderById = useMemo(
    () => new Map(orders.map((o) => [o.id, o])),
    [orders]
  );
  const activeOrdersCount = useMemo(
    () =>
      myDeliveries.filter(
        (del) => normalizeDeliveryStatusKey(del.delivery_status) !== "delivered"
      ).length,
    [myDeliveries]
  );
  const isStoreOpen = merchant?.isOpen !== false;
  const activePlan: MerchantPlanTier =
    merchant?.merchantPlan || (merchant?.isProsumer ? "aliado_pro" : "base");

  if (authStatus === "checking") {
    return (
      <div className="min-h-screen eco-page font-sans flex flex-col justify-center px-4 py-8">
        <div className="max-w-md w-full mx-auto rounded-2xl eco-card p-6 sm:p-8 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl eco-inset flex items-center justify-center text-3xl animate-pulse">
            🏪
          </div>
          <h1 className="font-brand text-2xl eco-text">
            Verificando acceso a tu puesto...
          </h1>
          <p className="text-base eco-text-muted">
            Por seguridad, comprobamos tu sesión antes de mostrar tus datos.
          </p>
        </div>
      </div>
    );
  }

  if (authStatus !== "authenticated" || !merchant?.isLoggedIn) {
    return (
      <div className="min-h-screen eco-page font-sans flex flex-col justify-center px-4 py-8">
        <div className="max-w-md w-full mx-auto space-y-5">
          <button
            type="button"
            onClick={() => void handleMerchantLogout(true)}
            className="inline-flex items-center gap-1.5 px-4 min-h-[48px] rounded-2xl eco-btn-ghost text-base font-bold"
          >
            ← Inicio
          </button>

          <div className="rounded-2xl eco-card-gold p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-oro via-brillo to-madera p-0.5 flex items-center justify-center shadow-md">
                <div className="w-full h-full rounded-2xl bg-bosque flex items-center justify-center text-3xl">
                  🏪
                </div>
              </div>
              <h1 className="font-brand text-2xl sm:text-3xl eco-text">
                Puesto de la Caserita
              </h1>
              <p className="text-base eco-text-muted">
                Ingresa a tu puesto o abre uno gratis para vender en tu barrio.
              </p>
              <span className="inline-block px-3 py-1 rounded-full eco-alert-success text-xs font-extrabold">
                {COMMUNITY_COPY.zeroCommission} · {COMMUNITY_COPY.pickupFree}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl eco-inset">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("login");
                  setAuthError(null);
                }}
                className={`min-h-[48px] py-3 rounded-xl text-sm font-extrabold uppercase tracking-wider transition ${
                  authTab === "login"
                    ? "bg-gradient-to-r from-oro to-brillo text-bosque shadow"
                    : "eco-text-muted hover:eco-text"
                }`}
              >
                Ingresar
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("register");
                  setAuthError(null);
                }}
                className={`min-h-[48px] py-3 rounded-xl text-sm font-extrabold uppercase tracking-wider transition ${
                  authTab === "register"
                    ? "bg-gradient-to-r from-brote to-[#5cd060] text-bosque shadow"
                    : "eco-text-muted hover:eco-text"
                }`}
              >
                Abrir Puesto
              </button>
            </div>

            {authError && (
              <div className="p-3.5 rounded-xl eco-alert-error text-base font-bold text-center">
                ⚠️ {authError}
              </div>
            )}

            {authTab === "login" ? (
              <form onSubmit={handleMerchantLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase eco-text mb-1">
                    Tu Nombre, Puesto o WhatsApp
                  </label>
                  <input
                    type="text"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="Ej. Sabores del Barrio o 70000002"
                    className="w-full px-4 py-3.5 min-h-[48px] rounded-xl eco-input text-base"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase eco-text mb-1">
                    Número de WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value)}
                    placeholder="Ej. 70000002"
                    className="w-full px-4 py-3.5 min-h-[48px] rounded-xl eco-input text-base"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase eco-text-gold mb-1">
                    Clave secreta de 4 números (PIN)
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={loginPin}
                    onChange={(e) =>
                      setLoginPin(e.target.value.replace(/\D/g, "").slice(0, 4))
                    }
                    placeholder="• • • •"
                    className="w-full px-4 py-3.5 min-h-[48px] rounded-xl eco-input font-mono text-2xl font-bold tracking-[0.4em] text-center"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full min-h-[56px] py-4 rounded-2xl bg-gradient-to-r from-oro via-brillo to-oro text-bosque font-brand text-lg sm:text-xl shadow-gold-glow border-2 border-[#fff3cc]/70 active:scale-95 transition"
                >
                  {isSubmittingAuth ? authBusyText : "Entrar a mi Puesto"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleMerchantRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase eco-text mb-1">
                    1. Tu Nombre Completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={regOwnerName}
                    onChange={(e) => setRegOwnerName(e.target.value)}
                    placeholder="Ej. Juana Mamani"
                    className="w-full px-4 py-3.5 min-h-[48px] rounded-xl eco-input text-base"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase eco-text mb-1">
                    2. Nombre de tu Puesto o Negocio *
                  </label>
                  <input
                    type="text"
                    required
                    value={regStoreName}
                    onChange={(e) => setRegStoreName(e.target.value)}
                    placeholder="Ej. Salteñas Doña Juana"
                    className="w-full px-4 py-3.5 min-h-[48px] rounded-xl eco-input text-base"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase eco-text mb-1">
                    3. Número de WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="Ej. 76543210"
                    className="w-full px-4 py-3.5 min-h-[48px] rounded-xl eco-input text-base"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase eco-text-gold mb-1">
                    4. Clave secreta de 4 números (PIN) *
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={regPin}
                    onChange={(e) =>
                      setRegPin(e.target.value.replace(/\D/g, "").slice(0, 4))
                    }
                    placeholder="• • • •"
                    className="w-full px-4 py-3.5 min-h-[48px] rounded-xl eco-input font-mono text-2xl font-bold tracking-[0.4em] text-center"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full min-h-[56px] py-4 rounded-2xl bg-gradient-to-r from-brote via-[#5cd060] to-brote text-bosque font-brand text-lg sm:text-xl shadow-green-glow active:scale-95 transition"
                >
                  {isSubmittingAuth ? authBusyText : "Abrir mi Puesto Gratis"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen eco-page font-sans pb-16">
      <main className="max-w-md sm:max-w-3xl mx-auto px-4 pt-6 space-y-5">
        {/* Barra superior */}
        <div className="no-print flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => void handleMerchantLogout(true)}
            className="inline-flex items-center gap-1.5 px-4 min-h-[48px] py-2.5 rounded-2xl eco-btn-ghost text-sm font-bold"
          >
            ← Inicio
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCfgMessage(null);
                setCfgError(null);
                setActiveView(
                  activeView === "configuracion" ? "principal" : "configuracion"
                );
              }}
              className={`px-3.5 min-h-[48px] py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold transition ${
                activeView === "configuracion"
                  ? "bg-oro text-bosque shadow"
                  : "eco-btn-ghost"
              }`}
            >
              ⚙️{" "}
              {activeView === "configuracion"
                ? "Volver al Puesto"
                : "Configuración"}
            </button>

            <button
              type="button"
              onClick={() => void handleMerchantLogout(false)}
              className="px-3.5 min-h-[48px] py-2.5 rounded-2xl eco-btn-danger text-xs sm:text-sm font-bold"
            >
              Salir
            </button>
          </div>
        </div>

        {/* Mensajes globales */}
        {cfgMessage && (
          <div className="no-print p-3.5 rounded-2xl eco-alert-success text-sm font-bold">
            ✅ {cfgMessage}
          </div>
        )}
        {cfgError && (
          <div className="no-print p-3.5 rounded-2xl eco-alert-error text-sm font-bold">
            ⚠️ {cfgError}
          </div>
        )}

        {activeView === "configuracion" ? (
          <section className="rounded-2xl eco-card p-5 sm:p-6 space-y-6">
            <div className="border-b border-oro/20 pb-3">
              <h2 className="font-brand text-2xl eco-text">
                ⚙️ Configuración de tu Puesto
              </h2>
              <p className="text-sm eco-text-muted">
                Edita los datos de tu puesto, configura tu QR Simple bancario o
                elige un plan promocional opcional.
              </p>
            </div>

            <ThemeToggleSetting />

            <form onSubmit={handleSaveConfig} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase eco-text">
                  Foto de tu Puesto
                </label>
                <div className="flex items-center gap-4">
                  {cfgAvatarUrl ? (
                    <img
                      src={cfgAvatarUrl}
                      alt="Foto del puesto"
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-oro"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl eco-inset flex items-center justify-center text-2xl">
                      🏪
                    </div>
                  )}
                  <label className="px-4 py-3 rounded-xl eco-btn-ghost text-xs sm:text-sm font-extrabold cursor-pointer">
                    {uploadingBucket === "avatars"
                      ? "Optimizando foto..."
                      : "📷 Cambiar Foto"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file)
                          void uploadToBucket("avatars", file, setCfgAvatarUrl);
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase eco-text mb-1">
                  Nombre de tu Puesto
                </label>
                <input
                  type="text"
                  required
                  value={cfgStoreName}
                  onChange={(e) => setCfgStoreName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl eco-input text-base"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase eco-text mb-1">
                  Información / ¿Qué vendes?
                </label>
                <textarea
                  rows={2}
                  value={cfgStoreDescription}
                  onChange={(e) => setCfgStoreDescription(e.target.value)}
                  placeholder="Ej. Sopitas caseras, pan recién horneado, verduras frescas..."
                  className="w-full px-4 py-3 rounded-xl eco-input text-base"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase eco-text mb-1">
                    Dirección o Zona
                  </label>
                  <input
                    type="text"
                    value={cfgAddress}
                    onChange={(e) => setCfgAddress(e.target.value)}
                    placeholder="Zona, feria o calle"
                    className="w-full px-4 py-3 rounded-xl eco-input text-base"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase eco-text mb-1">
                    Horario de Atención
                  </label>
                  <input
                    type="text"
                    value={cfgSchedule}
                    onChange={(e) => setCfgSchedule(e.target.value)}
                    placeholder="Ej. Lun a Sáb 8:00 - 18:00"
                    className="w-full px-4 py-3 rounded-xl eco-input text-base"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase eco-text mb-1">
                  Cambiar clave PIN de 4 números (opcional)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={cfgPassword}
                  onChange={(e) =>
                    setCfgPassword(
                      e.target.value.replace(/\D/g, "").slice(0, 4)
                    )
                  }
                  placeholder="Déjalo vacío para mantener tu clave actual"
                  className="w-full px-4 py-3 rounded-xl eco-input text-base"
                />
              </div>

              {/* QR Simple bancario disponible desde Plan Base */}
              <div className="rounded-2xl eco-card-green p-4 space-y-2.5">
                <label className="block text-xs font-bold uppercase eco-text-green">
                  Tu Código QR Simple Bancario (Cobro directo en Bs · 0% comisión)
                </label>
                <div className="flex items-center gap-3.5">
                  {cfgBankQrUrl && (
                    <img
                      src={cfgBankQrUrl}
                      alt="QR Bancario"
                      className="w-20 h-20 rounded-xl object-cover border-2 border-oro"
                    />
                  )}
                  <label className="px-4 py-3 rounded-xl eco-btn-ghost text-xs sm:text-sm font-extrabold cursor-pointer">
                    {uploadingBucket === "qr-bancarios"
                      ? "Guardando QR..."
                      : "📲 Subir Imagen de tu QR Simple"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBankQrUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Planes escalonados de visibilidad y co-subsidio (en Bs, nunca 100% MOTES) */}
              <div className="pt-4 border-t border-oro/20 space-y-3.5">
                <div>
                  <span className="text-xs font-extrabold uppercase eco-text-gold block">
                    Planes Opcionales para Puestos (0% comisión en todos)
                  </span>
                  <h3 className="font-brand text-lg eco-text">
                    Visibilidad local y bonos promocionales de envío
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Plan Base */}
                  <div
                    className={`rounded-2xl p-4 space-y-2 border ${
                      activePlan === "base"
                        ? "border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30"
                        : "eco-inset border-oro/20"
                    }`}
                  >
                    <p className="text-xs font-extrabold uppercase eco-text-green">
                      Plan Base · 0 Bs
                    </p>
                    <p className="text-xs eco-text-muted">
                      Catálogo + QR Simple + Retiro gratis 0 Bs + Valoración.
                    </p>
                    <span className="inline-block text-[11px] font-bold eco-text">
                      {activePlan === "base" ? "✅ Activo" : "Incluido siempre"}
                    </span>
                  </div>

                  {/* Plan Impulso */}
                  <div
                    className={`rounded-2xl p-4 space-y-2.5 border ${
                      activePlan === "impulso"
                        ? "border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30"
                        : "eco-inset border-oro/25"
                    }`}
                  >
                    <p className="text-xs font-extrabold uppercase eco-text-gold">
                      Plan Impulso · 45 Bs/mes
                    </p>
                    <p className="text-xs eco-text-muted">
                      Prioridad zonal + <strong>3 bonos envío Bs 5</strong>.
                    </p>
                    <button
                      type="button"
                      disabled={upgradingPlan !== null}
                      onClick={() => void handleUpgradePlan("impulso")}
                      className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-oro to-brillo text-bosque font-extrabold text-xs uppercase shadow disabled:opacity-60"
                    >
                      {upgradingPlan === "impulso"
                        ? "Activando..."
                        : Number(merchant?.fiatBs ?? 0) >= 45
                          ? "Activar con saldo (45 Bs)"
                          : "Activar con QR (45 Bs)"}
                    </button>
                  </div>

                  {/* Plan Aliado Pro */}
                  <div
                    className={`rounded-2xl p-4 space-y-2.5 border ${
                      activePlan === "aliado_pro"
                        ? "border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30"
                        : "eco-inset border-oro/25"
                    }`}
                  >
                    <p className="text-xs font-extrabold uppercase eco-text-gold">
                      Aliado Pro · 95 Bs/mes
                    </p>
                    <p className="text-xs eco-text-muted">
                      Sello Aliado Pro + <strong>5 bonos envío Bs 5</strong>.
                    </p>
                    <button
                      type="button"
                      disabled={upgradingPlan !== null}
                      onClick={() => void handleUpgradePlan("aliado_pro")}
                      className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-brote to-[#5cd060] text-bosque font-extrabold text-xs uppercase shadow disabled:opacity-60"
                    >
                      {upgradingPlan === "aliado_pro"
                        ? "Activando..."
                        : Number(merchant?.fiatBs ?? 0) >= 95
                          ? "Activar con saldo (95 Bs)"
                          : "Activar con QR (95 Bs)"}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSavingConfig || uploadingBucket !== null}
                className="w-full py-4 rounded-2xl bg-brote text-bosque font-brand text-xl shadow-green-glow"
              >
                {isSavingConfig ? "Guardando..." : "Guardar Configuración"}
              </button>
            </form>
          </section>
        ) : (
          <>
            {/* Cabecera del puesto */}
            <header className="no-print rounded-2xl eco-card p-5 space-y-3.5">
              <div className="flex items-start gap-4">
                <label className="relative cursor-pointer shrink-0">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleQuickAvatarUpload}
                    className="hidden"
                  />
                  {merchant?.avatarUrl ? (
                    <img
                      src={merchant.avatarUrl}
                      alt={merchant.storeName}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-oro"
                    />
                  ) : (
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl eco-inset border-2 border-dashed border-oro/70 flex flex-col items-center justify-center text-center p-1">
                      <span className="text-xl">📷</span>
                      <span className="text-[10px] font-bold eco-text-gold leading-tight">
                        Foto
                      </span>
                    </div>
                  )}
                  <span className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-oro text-bosque text-xs font-extrabold flex items-center justify-center shadow">
                    ✎
                  </span>
                </label>

                <div className="min-w-0 flex-1 space-y-1">
                  <h1 className="font-brand text-2xl sm:text-3xl eco-text leading-tight">
                    {merchant?.storeName}
                  </h1>
                  <p className="text-sm font-semibold eco-text-muted">
                    Propietaria:{" "}
                    <strong className="eco-text">{merchant?.name}</strong>
                  </p>
                  {merchant?.phone && (
                    <p className="text-sm font-bold eco-text-green">
                      📱 Contacto WhatsApp: {merchant.phone}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-oro/20 space-y-1.5 text-sm">
                {merchant?.storeDescription ? (
                  <p className="eco-text">{merchant.storeDescription}</p>
                ) : (
                  <p className="text-xs eco-text-muted">
                    Agrega una descripción, dirección y horario en ⚙️
                    Configuración para que tus vecinos te encuentren fácil.
                  </p>
                )}
                {(merchant?.address || merchant?.schedule) && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold eco-text-muted">
                    {merchant?.address && <span>📍 {merchant.address}</span>}
                    {merchant?.schedule && <span>🕒 {merchant.schedule}</span>}
                  </div>
                )}
              </div>
            </header>

            {/* Navegación en 3 pestañas grandes */}
            <nav
              aria-label="Secciones del puesto"
              className="no-print grid grid-cols-3 gap-1.5 sm:gap-2 p-1 sm:p-1.5 rounded-2xl eco-inset"
            >
              <button
                type="button"
                onClick={() => setCaseritaTab("pedidos")}
                className={`min-h-[52px] px-1.5 sm:px-2.5 py-2 rounded-xl text-[11px] sm:text-sm font-extrabold transition flex items-center justify-center gap-1 sm:gap-1.5 ${
                  caseritaTab === "pedidos"
                    ? "bg-gradient-to-r from-oro to-brillo text-bosque shadow"
                    : "eco-text-muted hover:eco-text"
                }`}
              >
                <span>📦 Pedidos</span>
                <span
                  className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-extrabold ${
                    activeOrdersCount > 0
                      ? "bg-brote text-bosque"
                      : "bg-oro/20 eco-text-gold"
                  }`}
                >
                  {activeOrdersCount > 0
                    ? activeOrdersCount
                    : myDeliveries.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCaseritaTab("puesto")}
                className={`min-h-[52px] px-1.5 sm:px-2.5 py-2 rounded-xl text-[11px] sm:text-sm font-extrabold transition flex items-center justify-center gap-1 sm:gap-1.5 ${
                  caseritaTab === "puesto"
                    ? "bg-gradient-to-r from-brote to-[#5cd060] text-bosque shadow"
                    : "eco-text-muted hover:eco-text"
                }`}
              >
                <span>🏪 Puesto</span>
                <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-bosque/15 dark:bg-bosque/40 text-[10px] sm:text-[11px] font-extrabold">
                  {myProducts.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCaseritaTab("valoracion")}
                className={`min-h-[52px] px-1.5 sm:px-2.5 py-2 rounded-xl text-[11px] sm:text-sm font-extrabold transition flex items-center justify-center gap-1 sm:gap-1.5 ${
                  caseritaTab === "valoracion"
                    ? "bg-gradient-to-r from-emerald-500 to-teal-400 text-bosque shadow"
                    : "eco-text-muted hover:eco-text"
                }`}
              >
                <span>📊 Valoración</span>
              </button>
            </nav>

            {caseritaTab === "pedidos" ? (
              <CaseritaOrdersTab
                deliveries={myDeliveries}
                orderById={orderById}
                isLoading={isLoadingData}
                pickupBusyId={pickupBusyId}
                onRefresh={() => void loadProtectedMerchantData()}
                onConfirmPickup={(deliveryId, pin) =>
                  void handleConfirmPickup(deliveryId, pin)
                }
              />
            ) : caseritaTab === "valoracion" ? (
              <BusinessValuationModule
                merchantId={merchant?.id}
                defaultStoreName={merchant?.storeName}
                defaultOwnerName={merchant?.name}
                defaultZone={merchant?.address}
                compact
              />
            ) : (
              merchant && (
                <CaseritaStoreTab
                  merchant={merchant}
                  products={myProducts}
                  isLoadingData={isLoadingData}
                  isStoreOpen={isStoreOpen}
                  isTogglingOpen={isTogglingOpen}
                  onToggleStoreOpen={handleToggleStoreOpen}
                  onOpenConfig={() => setActiveView("configuracion")}
                  onOpenCreateProduct={openCreateModal}
                  onOpenEditProduct={openEditModal}
                  onDeleteProduct={handleDeleteProduct}
                  libretaSlot={
                    <CommunityLedgerCard
                      role="merchant"
                      balanceBs={merchant.fiatBs ?? 0}
                      balanceMotes={merchant.motes ?? 0}
                      moteCyclesIdle={merchant.moteCyclesIdle ?? 0}
                      rechargeAmountBs={45}
                      movementsCount={myDeliveries.length}
                      onViewMovements={() => setCaseritaTab("pedidos")}
                      onOpenRecharge={() => {
                        setQrModalPurpose("fiat_topup");
                        setQrModalAmountBs(50);
                        setIsQrModalOpen(true);
                      }}
                      compact
                    />
                  }
                />
              )
            )}
          </>
        )}
      </main>

      <QuickProductModal
        open={isModalOpen}
        step={productStep}
        isEditing={Boolean(editingProduct)}
        storeName={merchant?.storeName || ""}
        name={name}
        priceMotes={priceMotes}
        imageUrl={imageUrl}
        compressedKb={lastCompressedKb}
        isUploadingImage={uploadingBucket === "product-images"}
        isSubmitting={isSubmittingProduct}
        error={productError}
        priceInputRef={priceInputRef}
        onNameChange={setName}
        onPriceChange={setPriceMotes}
        onSelectFile={(file) =>
          void uploadToBucket("product-images", file, setImageUrl)
        }
        onContinueToPreview={handleContinueToPreview}
        onCorrectPrice={handleCorrectPrice}
        onConfirmPublish={handleConfirmPublishProduct}
        onClose={() => setIsModalOpen(false)}
      />

      <BankQrRechargeModal
        open={isQrModalOpen}
        role="merchant"
        purpose={qrModalPurpose}
        amountBs={qrModalAmountBs}
        subtitle={
          qrModalPurpose === "merchant_aliado_pro"
            ? "Activa Plan Aliado Pro (95 Bs/mes) con QR Simple para recibir 5 bonos de envío Bs 5."
            : qrModalPurpose === "merchant_impulso"
              ? "Activa Plan Impulso (45 Bs/mes) con QR Simple para recibir 3 bonos de envío Bs 5."
              : "Recarga saldo operativo en Bolivianos (Bs) mediante QR Simple."
        }
        onQrCredited={(event: QrCreditedEvent) => {
          if (event.merchant) {
            setMerchant(event.merchant);
            syncConfigFields(event.merchant);
          }
          setCfgError(null);
          setCfgMessage(
            translateBackendMessage(event.message) ||
              "¡Operación confirmada por QR Simple!"
          );
          setIsQrModalOpen(false);
        }}
        onQrError={(errMsg) => {
          setCfgError(sanitizeUserError(errMsg));
        }}
        onClose={() => setIsQrModalOpen(false)}
      />
    </div>
  );
}
