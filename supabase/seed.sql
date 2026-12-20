-- Legitimate default curriculum only. No fake schools, achievements or statistics.
with seed(title, description, duration_minutes, display_order, publication_status) as (
  values
    ('Introduction and student interaction','Welcome and student interaction',15,1,'published'),
    ('Electronics in everyday life','Identify electronics in familiar devices',25,2,'published'),
    ('Fundamentals of embedded systems','Explain controllers and programmed behaviour',30,3,'published'),
    ('Sensors, controllers and actuators','Teach the Sense — Think — Act cycle',30,4,'published'),
    ('Break','Short break',10,5,'published'),
    ('Introduction to robotics','Mechanics, electronics and control concepts',30,6,'published'),
    ('Live project demonstrations','Supervised proposed project demonstrations',40,7,'published'),
    ('Student hands-on activities','Safe guided practical activities',30,8,'published'),
    ('Future technology and career guidance','Explore learning pathways and careers',15,9,'published'),
    ('Quiz, feedback and closing','Knowledge check and feedback',15,10,'published')
)
insert into curriculum_sessions(title, description, duration_minutes, display_order, publication_status)
select seed.title, seed.description, seed.duration_minutes, seed.display_order,
       seed.publication_status::public.publication_status
from seed
where not exists (
  select 1
  from curriculum_sessions current_session
  where current_session.title = seed.title
);

insert into lab_categories(slug,title,description,display_order,publication_status) values
('electronics','Electronics','Ohm’s law, LEDs and resistor circuits',1,'published'),
('digital-electronics','Digital electronics','Interactive digital logic gates',2,'published'),
('sensors','Sensors','Educational environmental sensor models',3,'published'),
('automation','Automation','Sense, think and act systems',4,'published'),
('robotics','Robotics','A lightweight two-dimensional robot simulator',5,'published'),
('microcontrollers','Microcontrollers','Safe predefined Arduino-style templates',6,'published')
on conflict (slug) do nothing;

insert into lab_experiments(category_id,slug,title,description,difficulty,estimated_minutes,learning_objectives,simulation_template,publication_status,display_order)
select categories.id, seed.slug, seed.title, seed.description, seed.difficulty,
       seed.estimated_minutes, seed.learning_objectives, seed.simulation_template,
       seed.publication_status::public.publication_status, seed.display_order
from (values
  ('electronics','ohms-law','Ohm’s Law','Explore the relationship between voltage, current and resistance.','Beginner',8,array['Relate voltage, current and resistance'],'ohms-law','published',1),
  ('electronics','led-resistor','LED with a resistor','Estimate current in a series resistor and idealized LED circuit.','Beginner',10,array['Understand current limiting'],'led-series','published',2),
  ('electronics','voltage-divider','Voltage divider','Explore how the lower resistor determines output voltage.','Intermediate',8,array['Calculate divider output voltage'],'voltage-divider','published',3),
  ('digital-electronics','logic-gates','Logic gates','Toggle binary inputs and examine truth tables.','Beginner',10,array['Connect inputs and outputs'],'logic-gates','published',4),
  ('sensors','ldr-streetlight','Light sensor streetlight','Change simulated brightness and observe a threshold decision.','Beginner',8,array['Relate sensor inputs to output decisions'],'sensor-model','published',5),
  ('robotics','robot-obstacle-course','Obstacle course robot','Drive a 2D differential robot around an obstacle.','Intermediate',12,array['Explore movement and collision detection'],'robot-2d','published',6)
) as seed(category_slug,slug,title,description,difficulty,estimated_minutes,learning_objectives,simulation_template,publication_status,display_order)
join lab_categories categories on categories.slug = seed.category_slug
on conflict (slug) do nothing;

insert into lab_components(slug,name,component_type,description,simulation_supported,publication_status,display_order) values
('battery','Battery','battery','Ideal DC supply in the single-loop teaching model.',true,'published',1),
('resistor','Resistor','resistor','Ideal positive resistor; supported for series-loop calculations.',true,'published',2),
('led','LED','led','Fixed forward-drop approximation; reverse bias is not solved.',true,'published',3),
('switch','Switch','switch','Open or closed ideal switch in the supported series loop.',true,'published',4),
('ground','Ground return','ground','Return marker required by the teaching loop model.',true,'published',5),
('capacitor','Capacitor','capacitor','Not supported by the current circuit solver.',false,'published',6),
('oscilloscope','Oscilloscope','oscilloscope','Not supported by the current circuit solver.',false,'published',7)
on conflict (slug) do nothing;
