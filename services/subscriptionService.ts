
import { ViewState, PlanType, Subscription, DurationType, PlanDefinition } from '../types';

export const checkSubscriptionAccess = (subscription: Subscription, view: ViewState, planConfig: Record<PlanType, PlanDefinition>): boolean => {
    // Always allow Dashboard, Guide, Settings, and Super Admin panel regardless of expiry/plan
    if (view === ViewState.DASHBOARD || view === ViewState.GUIDE || view === ViewState.SUPER_ADMIN) return true;

    // 1. Check Expiry
    const today = new Date();
    const endDate = new Date(subscription.endDate);
    
    // If expired, block everything else
    if (today > endDate || !subscription.isActive) {
        return false;
    }

    // 2. Check Plan Level from Dynamic Config
    const currentPlanDef = planConfig[subscription.plan];
    if (!currentPlanDef) return false; // Fallback

    return currentPlanDef.features.includes(view);
};

export const calculateEndDate = (duration: DurationType): string => {
    const date = new Date();
    if (duration === 'MONTHLY') {
        date.setMonth(date.getMonth() + 1);
    } else if (duration === 'HALF_YEARLY') {
        date.setMonth(date.getMonth() + 6);
    } else if (duration === 'YEARLY') {
        date.setFullYear(date.getFullYear() + 1);
    }
    return date.toISOString();
};
