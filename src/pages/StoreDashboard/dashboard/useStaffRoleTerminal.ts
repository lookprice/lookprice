import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "../../../services/api";
import { User } from "../../../types";
import { StaffWaiter, getStoreWaiters } from "../../../utils/staffHelpers";
import { DashboardStaffRole } from "./buildDashboardNav";

interface UseStaffRoleTerminalParams {
  user: User;
  slug?: string;
  branding: any;
  setBranding: React.Dispatch<React.SetStateAction<any>>;
  currentStoreId?: number;
  isTr: boolean;
}

export function useStaffRoleTerminal({
  user,
  slug,
  branding,
  setBranding,
  currentStoreId,
  isTr,
}: UseStaffRoleTerminalParams) {
  const staffScope = String(slug || user?.store_id || 'default').trim().toLowerCase();

  const [activeStaffRole, setActiveStaffRole] = useState<DashboardStaffRole>(() => {
    if (user?.role === 'superadmin') return 'manager';
    return (localStorage.getItem(`lookprice_active_staff_role_${staffScope}`) as DashboardStaffRole) || 'manager';
  });

  const [activeWaiterId, setActiveWaiterId] = useState<string>(() => {
    return localStorage.getItem(`lookprice_active_waiter_id_${staffScope}`) || 'w_1';
  });
  const [activeWaiterName, setActiveWaiterName] = useState<string>(() => {
    return localStorage.getItem(`lookprice_active_waiter_name_${staffScope}`) || 'Garson 1 (Ahmet)';
  });

  const [managerPin, setManagerPin] = useState(() => localStorage.getItem(`lookprice_manager_pin_${staffScope}`) || '1234');
  const [cashierPin, setCashierPin] = useState(() => localStorage.getItem(`lookprice_cashier_pin_${staffScope}`) || '2222');
  const [waiterPin, setWaiterPin] = useState(() => localStorage.getItem(`lookprice_waiter_pin_${staffScope}`) || '3333');

  const lastStaffScopeRef = useRef(staffScope);
  useEffect(() => {
    if (lastStaffScopeRef.current !== staffScope) {
      lastStaffScopeRef.current = staffScope;
      setActiveStaffRole(
        user?.role === 'superadmin'
          ? 'manager'
          : ((localStorage.getItem(`lookprice_active_staff_role_${staffScope}`) as DashboardStaffRole) || 'manager')
      );
      setActiveWaiterId(localStorage.getItem(`lookprice_active_waiter_id_${staffScope}`) || 'w_1');
      setActiveWaiterName(localStorage.getItem(`lookprice_active_waiter_name_${staffScope}`) || 'Garson 1 (Ahmet)');
      setManagerPin(localStorage.getItem(`lookprice_manager_pin_${staffScope}`) || '1234');
      setCashierPin(localStorage.getItem(`lookprice_cashier_pin_${staffScope}`) || '2222');
      setWaiterPin(localStorage.getItem(`lookprice_waiter_pin_${staffScope}`) || '3333');
    }
  }, [staffScope, user?.role]);

  const [showRoleModal, setShowRoleModal] = useState(false);
  const [modalRole, setModalRole] = useState<DashboardStaffRole>('waiter');
  const [modalSelectedWaiterId, setModalSelectedWaiterId] = useState<string>('w_1');
  const [pinValue, setPinValue] = useState('');
  const [pinError, setPinError] = useState(false);
  const [isEditingPins, setIsEditingPins] = useState(false);
  const [staffConfigTab, setStaffConfigTab] = useState<'pins' | 'waiters'>('waiters');
  const [editableWaiters, setEditableWaiters] = useState<StaffWaiter[]>([]);

  const waiterList = useMemo(() => {
    return getStoreWaiters(branding);
  }, [branding]);

  useEffect(() => {
    if (waiterList && waiterList.length > 0) {
      setEditableWaiters(JSON.parse(JSON.stringify(waiterList)));
      if (!modalSelectedWaiterId || !waiterList.some(w => w.id === modalSelectedWaiterId)) {
        setModalSelectedWaiterId(waiterList[0]?.id || 'w_1');
      }
    }
  }, [waiterList]);

  useEffect(() => {
    if (lastStaffScopeRef.current !== staffScope) return;
    localStorage.setItem(`lookprice_active_staff_role_${staffScope}`, activeStaffRole);
  }, [activeStaffRole, staffScope]);

  useEffect(() => {
    if (lastStaffScopeRef.current !== staffScope) return;
    localStorage.setItem(`lookprice_active_waiter_id_${staffScope}`, activeWaiterId);
    localStorage.setItem(`lookprice_active_waiter_name_${staffScope}`, activeWaiterName);
  }, [activeWaiterId, activeWaiterName, staffScope]);

  useEffect(() => {
    if (lastStaffScopeRef.current !== staffScope) return;
    localStorage.setItem(`lookprice_manager_pin_${staffScope}`, managerPin);
  }, [managerPin, staffScope]);

  useEffect(() => {
    if (lastStaffScopeRef.current !== staffScope) return;
    localStorage.setItem(`lookprice_cashier_pin_${staffScope}`, cashierPin);
  }, [cashierPin, staffScope]);

  useEffect(() => {
    if (lastStaffScopeRef.current !== staffScope) return;
    localStorage.setItem(`lookprice_waiter_pin_${staffScope}`, waiterPin);
  }, [waiterPin, staffScope]);

  const openRoleModal = () => {
    setModalRole(activeStaffRole);
    setPinValue('');
    setPinError(false);
    setIsEditingPins(false);
    setShowRoleModal(true);
  };

  const closeRoleModal = () => {
    setShowRoleModal(false);
    setIsEditingPins(false);
    setPinValue('');
  };

  const handleVerifyRolePin = (pinToVerify: string) => {
    let isValid = false;
    let resolvedWaiter: StaffWaiter | undefined;

    if (modalRole === 'manager') {
      isValid = pinToVerify === managerPin;
    } else if (modalRole === 'cashier') {
      isValid = pinToVerify === cashierPin;
    } else if (modalRole === 'waiter') {
      resolvedWaiter = waiterList.find(w => w.id === modalSelectedWaiterId);
      if (resolvedWaiter && resolvedWaiter.pin === pinToVerify) {
        isValid = true;
      } else {
        const matchingWaiter = waiterList.find(w => w.active && w.pin === pinToVerify);
        if (matchingWaiter) {
          isValid = true;
          resolvedWaiter = matchingWaiter;
        } else if (pinToVerify === waiterPin) {
          isValid = true;
          resolvedWaiter = waiterList[0];
        }
      }
    }

    if (isValid) {
      setActiveStaffRole(modalRole);
      if (modalRole === 'waiter' && resolvedWaiter) {
        setActiveWaiterId(resolvedWaiter.id);
        setActiveWaiterName(resolvedWaiter.name);
      }
      setShowRoleModal(false);
      setPinValue('');
      setPinError(false);
      toast.success(
        isTr
          ? `${modalRole === 'manager' ? 'Yönetici' : modalRole === 'cashier' ? 'Kasiyer' : `Garson (${resolvedWaiter?.name || 'Garson'})`} oturumu açıldı!`
          : `Switched to ${modalRole === 'manager' ? 'Manager' : modalRole === 'cashier' ? 'Cashier' : `Waiter (${resolvedWaiter?.name || 'Waiter'})`} role!`
      );
    } else {
      setPinError(true);
      setPinValue('');
      if (navigator.vibrate) {
        navigator.vibrate(200);
      }
    }
  };

  const handleSaveStaffConfig = async () => {
    try {
      const updatedBranding = {
        ...branding,
        waiter_list: editableWaiters,
      };
      await api.updateBranding(updatedBranding, currentStoreId);
      setBranding(updatedBranding);
      setIsEditingPins(false);
      toast.success(isTr ? 'Kadro & PIN yapılandırması başarıyla kaydedildi!' : 'Staff & PIN settings saved!');
    } catch {
      toast.error(isTr ? 'Kaydedilirken hata oluştu' : 'Failed to save staff settings');
    }
  };

  return {
    activeStaffRole,
    activeWaiterId,
    activeWaiterName,
    managerPin,
    setManagerPin,
    cashierPin,
    setCashierPin,
    showRoleModal,
    openRoleModal,
    closeRoleModal,
    modalRole,
    setModalRole,
    modalSelectedWaiterId,
    setModalSelectedWaiterId,
    pinValue,
    setPinValue,
    pinError,
    setPinError,
    isEditingPins,
    setIsEditingPins,
    staffConfigTab,
    setStaffConfigTab,
    editableWaiters,
    setEditableWaiters,
    waiterList,
    handleVerifyRolePin,
    handleSaveStaffConfig,
  };
}
