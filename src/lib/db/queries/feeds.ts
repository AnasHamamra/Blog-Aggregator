import { db } from "..";
import { feeds } from "../../../schema.js";
import { users } from "../../../schema.js";
import { eq , sql} from "drizzle-orm";
import { feedFollows } from "../../../schema.js";


export async function createFeed(
  name: string,
  url: string,
  userId: string
) {

  const [feed] = await db
    .insert(feeds)
    .values({
      name,
      url,
      userId,
    })
    .returning();

  return feed;
}

export async function getFeeds() {
  const result = await db
    .select({
      id: feeds.id,
      name: feeds.name,
      url: feeds.url,
      userName: users.name,
    })
    .from(feeds)
    .innerJoin(
      users,
      eq(feeds.userId, users.id)
    );

  return result;
}

export async function createFeedFollow(
  userId: string,
  feedId: string
) {

  const [follow] = await db
    .insert(feedFollows)
    .values({
      userId,
      feedId,
    })
    .returning();


  const result = await db
    .select({
      id: feedFollows.id,
      createdAt: feedFollows.createdAt,
      updatedAt: feedFollows.updatedAt,

      userName: users.name,
      feedName: feeds.name,
    })
    .from(feedFollows)
    .innerJoin(
      users,
      eq(feedFollows.userId, users.id)
    )
    .innerJoin(
      feeds,
      eq(feedFollows.feedId, feeds.id)
    )
    .where(eq(feedFollows.id, follow.id));


  return result[0];
}

export async function getFeedByUrl(
  url: string
) {

  const result = await db
    .select()
    .from(feeds)
    .where(eq(feeds.url, url));


  return result[0];
}

export async function getFeedFollowsForUser(
 userId:string
){

return await db
.select({
 feedName: feeds.name,
 userName: users.name,
})
.from(feedFollows)
.innerJoin(
 feeds,
 eq(feedFollows.feedId, feeds.id)
)
.innerJoin(
 users,
 eq(feedFollows.userId, users.id)
)
.where(
 eq(feedFollows.userId,userId)
);

}

export async function markFeedFetched(
  feedId:string
){

  await db
    .update(feeds)
    .set({
      lastFetchedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(
      eq(feeds.id, feedId)
    );

}


export async function getNextFeedToFetch() {

  const result = await db
    .select()
    .from(feeds)
    .orderBy(
      sql`last_fetched_at NULLS FIRST`
    )
    .limit(1);


  return result[0];
}

export type Feed = typeof feeds.$inferSelect;