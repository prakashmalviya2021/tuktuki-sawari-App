import { createFileRoute, notFound } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { getSignupData } from '@/lib/onboarding.functions';
import { SignupForm } from '@/components/signup-form';
const signupOptions=queryOptions({queryKey:['signup-data'],queryFn:()=>getSignupData(),staleTime:30_000});
export const Route=createFileRoute('/signup/$role')({beforeLoad:({params})=>{if(params.role!=='rider')throw notFound();},loader:({context})=>context.queryClient.ensureQueryData(signupOptions),head:()=>({meta:[{title:'Rider signup · Tuktuki'},{name:'description',content:'Create your Tuktuki rider account with your mobile number.'},{property:'og:title',content:'Join Tuktuki as a rider'},{property:'og:description',content:'Your local journeys start with Tuktuki.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:SignupPage});
function SignupPage(){const {data}=useSuspenseQuery(signupOptions);const {role}=Route.useParams();if(role!=='rider')return null;return <main className="page-container"><SignupForm role="rider" data={data}/></main>;}