import type { Snapshot } from '../../services/github/model.ts';

// Negative IDs cannot overlap validated GitHub records. Never save this fixture.
const date = '2026-01-01T00:00:00Z';
const examples = [
  ['Sunroom','JavaScript',265], ['Forge','Rust',62], ['Indigo','TypeScript',130],
  ['Moonrise','C++',40], ['Ember','Java',150], ['Wisteria','CSS',73],
  ['Sakura','HTML',324], ['Riverbank','Python',190], ['Hearth','Go',18],
] as const;
export const demo: Snapshot = {
  profile: {id:-411,login:'Demo',name:'The arboretum',type:'User',public_repos:examples.length},
  observedAt:date, complete:true,
  repositories: examples.map(([name,language,count],i)=>({
    id:i-10, name, language, description:'Illustrative project with simulated activity.',
    fullName:name,url:'',branch:'main',stars:i*5,forks:i,fork:false,archived:false,
    createdAt:date,updatedAt:date,pushedAt:date,seed:451+i*37,attemptedAt:null,
    commits:{count,tip:null,checkedAt:date}, stale:false,
  })),
};
