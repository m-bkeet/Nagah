import React, { createContext, useContext, useState, useEffect } from 'react';

export interface CenterProfileData {
  nameArabic: string;
  nameEnglish: string;
  code: string;
  licenseNumber: string;
  taxNumber: string;
  email: string;
  website: string;
  logoUrl: string | null;
  stampUrl: string | null;
  mainBranch: {
    name: string;
    address: string;
    phones: string;
    manager: string;
  };
  badrBranch: {
    name: string;
    address: string;
    phones: string;
    manager: string;
  };
}

const DEFAULT_PROFILE: CenterProfileData = {
  nameArabic: 'مركز النجاح للتدريب والاستشارات',
  nameEnglish: 'Nagah Training & Consulting',
  code: 'NGH-ACADEMY-2026',
  licenseNumber: 'CR-849204-EDU',
  taxNumber: 'TX-992-104-582',
  email: 'nagah.tcn@gmail.com',
  website: 'https://nagah.edu.eg',
  logoUrl: null,
  stampUrl: null,
  mainBranch: {
    name: 'فرع النجاح الرئيسي (المقر الإداري والمعامل)',
    address: 'المقر الإداري — المعمل المركزي 1 & 2 (16 جهاز طالب + جهاز مدرب)',
    phones: '01001500686 / 01012345678',
    manager: 'د. محمد رمضان بخيت'
  },
  badrBranch: {
    name: 'فرع مدينة بدر (مجمع الأمل التقني)',
    address: 'مجمع الأمل — المعمل التقني المتطور (15 جهاز طالب + معمل روبوتيكس)',
    phones: '01066264312 / 01234567890',
    manager: 'د. عماد حامد أبو النيل'
  }
};

interface CenterProfileContextType {
  profileData: CenterProfileData;
  updateProfileData: (data: Partial<CenterProfileData>) => void;
}

const CenterProfileContext = createContext<CenterProfileContextType | undefined>(undefined);

const STORAGE_KEY = 'nagah_center_profile_v1';

export const CenterProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profileData, setProfileData] = useState<CenterProfileData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_PROFILE, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.warn('Failed to load center profile settings', e);
    }
    return DEFAULT_PROFILE;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profileData));
    } catch (e) {
      console.warn('Failed to persist center profile settings', e);
    }
  }, [profileData]);

  // Sync across tabs
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setProfileData({ ...DEFAULT_PROFILE, ...JSON.parse(e.newValue) });
        } catch (err) {}
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const updateProfileData = (data: Partial<CenterProfileData>) => {
    setProfileData(prev => ({ ...prev, ...data }));
  };

  return (
    <CenterProfileContext.Provider value={{ profileData, updateProfileData }}>
      {children}
    </CenterProfileContext.Provider>
  );
};

export const useCenterProfile = () => {
  const context = useContext(CenterProfileContext);
  if (context === undefined) {
    throw new Error('useCenterProfile must be used within a CenterProfileProvider');
  }
  return context;
};
