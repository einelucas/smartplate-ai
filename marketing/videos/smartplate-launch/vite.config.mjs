import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const here=path.dirname(fileURLToPath(import.meta.url)), repo=path.resolve(here,'../../..');
const require=createRequire(path.join(repo,'package.json'));
const tailwind=require('tailwindcss');
const local=n=>path.join(here,'src/stubs',n+'.tsx');
export default defineConfig({root:here,publicDir:path.join(repo,'public'),plugins:[react()],server:{host:'127.0.0.1',port:4173,strictPort:true,fs:{allow:[repo]}},resolve:{dedupe:['react','react-dom','@tanstack/react-query'],alias:[
{find:'@clerk/nextjs',replacement:local('clerk')},{find:'next/link',replacement:local('link')},{find:'next/image',replacement:local('image')},{find:'next/navigation',replacement:local('navigation')},{find:'next/dynamic',replacement:local('dynamic')},
...['useActivities','useActivityHistory','useActivityGoals','useCommunity','useHydration','useAchievements','useNotifications'].map(n=>({find:'@/hooks/'+n,replacement:local('hooks')})),{find:'@',replacement:repo}]},
css:{postcss:{plugins:[tailwind({content:[path.join(repo,'components/**/*.{ts,tsx}'),path.join(repo,'app/**/*.{ts,tsx}'),path.join(here,'src/**/*.{ts,tsx}')]})]}}});