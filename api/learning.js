import { cors, user, db, ownedCourse, failure, HttpError } from '../lib/billing.js';

// Read-only presentation API. Course ownership is checked on every request.
export default async function handler(req, res) {
  if (cors(req, res, 'GET')) return;
  try {
    const account = await user(req);
    const query = new URL(req.url, 'https://preview.invalid').searchParams;
    const courseId = query.get('courseId');
    if (courseId) {
      const course = await ownedCourse(account.id, courseId);
      const jobs = await db(`course_generation_jobs?user_id=eq.${account.id}&course_id=eq.${course.id}&status=eq.completed&select=course_plan,generated_modules&order=created_at.desc&limit=1`);
      return res.status(200).json({ course, plan: jobs?.[0]?.course_plan || null,
        modules: jobs?.[0]?.generated_modules || [] });
    }
    if ([...query.keys()].length) throw new HttpError(400, 'Consulta inválida.');
    const courses = await db(`courses?user_id=eq.${account.id}&select=id,title,description,created_at,status&order=created_at.desc&limit=100`);
    const jobs = await db(`course_generation_jobs?user_id=eq.${account.id}&status=neq.completed&select=id,topic,status,completed_modules,total_modules,error_message&order=created_at.desc&limit=10`);
    return res.status(200).json({ courses, jobs });
  } catch (error) { return failure(res, error); }
}
