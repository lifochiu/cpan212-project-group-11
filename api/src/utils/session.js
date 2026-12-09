// express-session uses callbacks. These helpers wrap them so controllers can await them.

// Logs the user in: a new session id (so an id someone planted before login is useless),
// the user's id in the session, then save it to MongoDB before answering.
export async function startUserSession(req, user) {
  await new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
  req.session.userId = user.id;
  await new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
}

// Logs the user out: deletes the session document from MongoDB.
export async function endUserSession(req) {
  await new Promise((resolve, reject) => {
    req.session.destroy((error) => (error ? reject(error) : resolve()));
  });
}
