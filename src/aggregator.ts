import {
    getNextFeedToFetch,
    markFeedFetched
   } from "./lib/db/queries/feeds.js";
   
   import { fetchFeed } from "./rss.js";
   import { createPost } from "./lib/db/queries/posts.js";
   
   export async function scrapeFeeds(){
   
   const feed =
   await getNextFeedToFetch();
   
   
   if(!feed){
    console.log("No feeds available");
    return;
   }
   
   
   console.log(
   `Fetching feed: ${feed.name}`
   );
   
   
   const rss =
   await fetchFeed(
    feed.url as string
   );
   
   
   await markFeedFetched(
    feed.id as string
   );
   
   
   for(const item of rss.channel.item){


    let publishedAt:Date;
    
    try {
    
     publishedAt =
     new Date(item.pubDate);
    
    
     if(isNaN(publishedAt.getTime())){
       publishedAt = new Date();
     }
    
    }
    catch {
    
     publishedAt = new Date();
    
    }
    
    
    
    try {
    
    await createPost(
     item.title,
     item.link,
     item.description,
     publishedAt,
     feed.id as string
    );
    
    
    console.log(
    `Saved post: ${item.title}`
    );
    
    
    }
    catch(err){
    
    console.log(
    `Skipping post: ${item.title}`
    );
    
    }
    
    
    }
   
   
   }