export function dueProjectIds(posts, projects, now = new Date()) {
  const projectDates = new Map(projects.map((project) => [project.id, project.published_at]));
  return [...new Set(posts.filter((post) => {
    const postTime = Date.parse(post.published_at);
    const projectTime = Date.parse(projectDates.get(post.project_id));
    return ['published', 'scheduled'].includes(post.status)
      && Number.isFinite(postTime)
      && postTime <= now.valueOf()
      && (!Number.isFinite(projectTime) || postTime > projectTime);
  })
    .map((post) => post.project_id))].sort();
}
