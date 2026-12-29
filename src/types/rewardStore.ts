// ============================================================================
// Nagah Domain: Reward Store Contract & Learning Privileges
// ============================================================================

export type RewardItemCategory = 
  | 'DIGITAL_AVATAR_ITEM'
  | 'SPECIAL_BADGE'
  | 'APPRECIATION_CERTIFICATE'
  | 'LAB_PRIVILEGE'
  | 'LEARNING_RESOURCE_PASS'
  | 'REAL_WORLD_GIFT';

export interface RewardStoreItem {
  id: string;
  itemCode: string;
  titleArabic: string;
  descriptionArabic: string;
  category: RewardItemCategory;
  coinPrice: number;
  minStarLevelRequired: number;
  availableStockQuantity?: number;
  iconName: string;
  previewImageUrl?: string;
  isActive: boolean;
}

export interface StudentRewardRedemption {
  redemptionId: string;
  studentId: string;
  itemId: string;
  coinsSpent: number;
  redeemedAtTimestamp: string;
  status: 'PENDING_APPROVAL' | 'DELIVERED' | 'REJECTED';
  deliveredByTrainerId?: string;
  auditHash: string;
}
