import { createContext, useContext, useState, type ReactNode } from 'react';
const Ctx=createContext<{adsHidden:boolean;setAdsHidden:(v:boolean)=>void}>({adsHidden:false,setAdsHidden:()=>{}});
export function AdVisibilityProvider({children}:{children:ReactNode}){const [adsHidden,setAdsHidden]=useState(false);return <Ctx.Provider value={{adsHidden,setAdsHidden}}>{children}</Ctx.Provider>;}
export const useAdVisibility=()=>useContext(Ctx);
