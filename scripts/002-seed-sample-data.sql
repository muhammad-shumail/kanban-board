-- Insert sample tasks for demonstration
INSERT INTO tasks (title, description, status, priority, assignee, due_date, position) VALUES
('Design landing page', 'Create wireframes and mockups for the new landing page', 'todo', 'high', 'Alice Johnson', '2024-02-15', 1),
('Implement user authentication', 'Set up login/signup functionality with JWT tokens', 'todo', 'urgent', 'Bob Smith', '2024-02-10', 2),
('Write API documentation', 'Document all REST endpoints with examples', 'todo', 'medium', 'Carol Davis', '2024-02-20', 3),
('Fix mobile responsive issues', 'Address layout problems on mobile devices', 'in-progress', 'high', 'Alice Johnson', '2024-02-12', 1),
('Optimize database queries', 'Improve performance of slow queries', 'in-progress', 'medium', 'Bob Smith', '2024-02-18', 2),
('Set up CI/CD pipeline', 'Configure automated testing and deployment', 'done', 'medium', 'Carol Davis', '2024-02-05', 1),
('Create user onboarding flow', 'Design and implement welcome screens', 'done', 'low', 'Alice Johnson', '2024-02-01', 2);
