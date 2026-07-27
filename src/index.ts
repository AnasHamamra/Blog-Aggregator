import {
  CommandsRegistry,
handlerFeeds,
middlewareLoggedIn,
  handlerLogin,
  handlerRegister,
  handlerReset,
  handlerUsers,
  handlerAddFeed,
  handlerAgg,
  handlerUnfollow,
  handlerBrowse,
  handlerFollow,
  handlerFollowing,
  registerCommand,
  runCommand,
} from "./commands.js";

async function main() {

  const registry: CommandsRegistry = {};


  registerCommand(
    registry,
    "login",
    handlerLogin
  );


  registerCommand(
    registry,
    "register",
    handlerRegister
  );
registerCommand(
  registry,
  "reset",
  handlerReset
);

registerCommand(
  registry,
  "users",
  handlerUsers
);

registerCommand(
  registry,
  "agg",
  handlerAgg
);

registerCommand(
  registry,
  "addfeed",
  middlewareLoggedIn(handlerAddFeed)
 );
registerCommand(
  registry,
  "feeds",
  handlerFeeds
);

registerCommand(
  registry,
  "follow",
  middlewareLoggedIn(handlerFollow)
 );


 registerCommand(
  registry,
  "following",
  middlewareLoggedIn(handlerFollowing)
 );
 registerCommand(
  registry,
  "unfollow",
  middlewareLoggedIn(handlerUnfollow)
);

registerCommand(
  registry,
  "browse",
  middlewareLoggedIn(handlerBrowse)
 );

  const args = process.argv.slice(2);


  if (args.length < 1) {
    console.error("Not enough arguments");
    process.exit(1);
  }


  const [cmdName, ...cmdArgs] = args;


  try {

    await runCommand(
      registry,
      cmdName,
      ...cmdArgs
    );

  } catch (err) {

    console.error(
      (err as Error).message
    );

    process.exit(1);
  }


  process.exit(0);
}


main();