import { setUser, readConfig } from "./config.js";
import {
  createUser,
  getUserByName,
  deleteAllUsers,
  getUsers,
} from "./lib/db/queries/users.js";

import {
  getPostsForUser
 } from "./lib/db/queries/posts.js";

import {
 createFeedFollow,
 getFeedFollowsForUser
} from "./lib/db/queries/feedFollows.js";

import {
  deleteFeedFollow
} from "./lib/db/queries/feedFollows.js";

import {
 getFeedByUrl
} from "./lib/db/queries/feeds.js";
import { fetchFeed } from "./rss.js";
import { createFeed } from "./lib/db/queries/feeds.js";
import type { Feed } from "./lib/db/queries/feeds.js";
import { getFeeds } from "./lib/db/queries/feeds.js";
import type { User } from "./schema.ts";
export type CommandHandler = (
  cmdName: string,
  ...args: string[]
) => Promise<void>;

export type UserCommandHandler = (
  cmdName: string,
  user: User,
  ...args: string[]
) => Promise<void>;

import { scrapeFeeds } from "./aggregator.js";
import { parseDuration } from "./utils.js";

export type CommandsRegistry = Record<string, CommandHandler>;


export function registerCommand(
  registry: CommandsRegistry,
  cmdName: string,
  handler: CommandHandler
): void {
  registry[cmdName] = handler;
}


export async function runCommand(
  registry: CommandsRegistry,
  cmdName: string,
  ...args: string[]
): Promise<void> {

  const handler = registry[cmdName];

  if (!handler) {
    throw new Error(`Unknown command: ${cmdName}`);
  }

  await handler(cmdName, ...args);
}


// LOGIN
export async function handlerLogin(
  cmdName: string,
  ...args: string[]
): Promise<void> {

  if (args.length === 0) {
    throw new Error("Username is required");
  }

  const username = args[0];

  const user = await getUserByName(username);

  if (!user) {
    throw new Error("User does not exist");
  }

  setUser(username);

  console.log(`Logged in as ${username}`);
}


// REGISTER
export async function handlerRegister(
  cmdName: string,
  ...args: string[]
): Promise<void> {

  if (args.length === 0) {
    throw new Error("Username is required");
  }

  const username = args[0];

  const existingUser = await getUserByName(username);

  if (existingUser) {
    throw new Error("User already exists");
  }

  const user = await createUser(username);

  setUser(username);

  console.log(`User ${username} created`);
  console.log(user);
}


// RESET
export async function handlerReset(
  cmdName: string,
  ...args: string[]
): Promise<void> {

  await deleteAllUsers();

  console.log("Database reset successfully");
}


// USERS
export async function handlerUsers(
  cmdName: string,
  ...args: string[]
): Promise<void> {

  const users = await getUsers();

  const config = readConfig();

  for (const user of users) {

    if (user.name === config.currentUserName) {
      console.log(`* ${user.name} (current)`);
    } else {
      console.log(`* ${user.name}`);
    }

  }
}


// AGG
export async function handlerAgg(
  cmdName:string,
  ...args:string[]
  ):Promise<void>{
  
  
  if(args.length < 1){
   throw new Error(
    "agg requires a duration"
   );
  }
  
  
  const timeBetweenRequests =
  parseDuration(args[0]);
  
  
  console.log(
  `Collecting feeds every ${args[0]}`
  );
  
  
  function handleError(err:unknown){
  
  console.error(
  (err as Error).message
  );
  
  }
  
  
  await scrapeFeeds()
  .catch(handleError);
  
  
  
  const interval =
  setInterval(()=>{
  
   scrapeFeeds()
   .catch(handleError);
  
  },timeBetweenRequests);
  
  
  
  await new Promise<void>(
  (resolve)=>{
  
  process.on(
  "SIGINT",
  ()=>{
  
  console.log(
  "Shutting down feed aggregator..."
  );
  
  
  clearInterval(interval);
  
  resolve();
  
  });
  
  
  });
  }

function printFeed(
  feed: Feed,
  user: User
) {

  console.log("Feed created:");
  console.log("  ID:", feed.id);
  console.log("  Name:", feed.name);
  console.log("  URL:", feed.url);
  console.log("  User:", user.name);

}

export async function handlerAddFeed(
  cmdName:string,
  user:User,
  ...args:string[]
 ): Promise<void> {

  if (args.length < 2) {
    throw new Error(
      "addfeed requires a name and url"
    );
  }


  const name = args[0];
  const url = args[1];


  


  const feed = await createFeed(
    name,
    url,
    user.id
  );
const follow = await createFeedFollow(
  user.id,
  feed.id
);


console.log(
 `${follow.userName} is following ${follow.feedName}`
);

  printFeed(
    feed,
    user
  );
}


export async function handlerFeeds(
  cmdName: string,
  ...args: string[]
): Promise<void> {

  const feeds = await getFeeds();

  for (const feed of feeds) {
    console.log(`* ${feed.name}`);
    console.log(`  URL: ${feed.url}`);
    console.log(`  User: ${feed.userName}`);
    console.log();
  }
}


export async function handlerFollow(
  cmdName:string,
  user:User,
  ...args:string[]
 ){

 if(args.length < 1){
   throw new Error(
    "follow requires a url"
   );
 }


 


 if(!user){
   throw new Error(
    "User not found"
   );
 }


 const feed = await getFeedByUrl(
  args[0]
 );


 if(!feed){
   throw new Error(
    "Feed not found"
   );
 }


 const follow = await createFeedFollow(
  user.id,
  feed.id
 );


 console.log(
  `${user.name} is following ${feed.name}`
 );

}

export async function handlerFollowing(
  cmdName:string,
  user:User,
  ...args:string[]
 ){



 if(!user){
  throw new Error(
   "User not found"
  );
 }


 const follows =
 await getFeedFollowsForUser(
   user.id
 );


 for(const follow of follows){

  console.log(
   `* ${follow.feedName}`
  );

 }


}

export function middlewareLoggedIn(
  handler: UserCommandHandler
): CommandHandler {

  return async (
    cmdName: string,
    ...args: string[]
  ): Promise<void> => {


    const config = readConfig();


    if (!config.currentUserName) {
      throw new Error(
        "No user logged in"
      );
    }


    const user = await getUserByName(
      config.currentUserName
    );


    if (!user) {
      throw new Error(
        `User ${config.currentUserName} not found`
      );
    }


    await handler(
      cmdName,
      user,
      ...args
    );

  };
}

export async function handlerUnfollow(
  cmdName: string,
  user: User,
  ...args: string[]
): Promise<void> {


  if (args.length < 1) {
    throw new Error(
      "unfollow requires a url"
    );
  }


  const url = args[0];


  const feed = await getFeedByUrl(url);


  if (!feed) {
    throw new Error(
      "Feed not found"
    );
  }


  await deleteFeedFollow(
    user.id,
    feed.id
  );


  console.log(
    `Unfollowed ${feed.name}`
  );

}

export async function handlerBrowse(
cmdName:string,
user:User,
...args:string[]
){

let limit = 2;


if(args.length > 0){

limit =
parseInt(args[0]);

}


const posts =
await getPostsForUser(
 user.id,
 limit
);


for(const post of posts){

console.log("----------------");

console.log(
post.title
);

console.log(
post.url
);

console.log(
post.feedName
);

console.log(
post.publishedAt
);

}


}