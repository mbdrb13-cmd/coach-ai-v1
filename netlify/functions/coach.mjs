import OpenAI from 'openai';
import { makeHandler, hasOpenAICredentials } from '../../server/coach-core.mjs';

export const config = {
 path:'/api/coach',
 method:'POST',
 rateLimit:{action:'rate_limit',aggregateBy:['domain','ip'],windowSize:60,windowLimit:8}
};

export default makeHandler({
 gatewayAvailable:()=>hasOpenAICredentials(),
 async generate({instructions,messages}){
  const client=new OpenAI({timeout:35000,maxRetries:0});
  const result=await client.responses.create({
   model:process.env.COACH_MODEL||'gpt-6-luna',
   instructions,
   input:messages,
   reasoning:{effort:'none'},
   max_output_tokens:700,
   store:false
  });
  return result.output_text;
 }
});
