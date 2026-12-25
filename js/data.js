/* ResumeIQ - Curated Skill Taxonomy, Job Roles, Samples & Action Verbs */
(function (global) {
  'use strict';

  const SKILL_CATEGORIES = [
    { id: 'languages', label: 'Languages', color: '#4F46E5', bg: '#EEF2FF' },
    { id: 'frontend', label: 'Frontend & UI', color: '#0284C7', bg: '#E0F2FE' },
    { id: 'backend', label: 'Backend & APIs', color: '#059669', bg: '#D1FAE5' },
    { id: 'data_ai', label: 'Data & AI/ML', color: '#7C3AED', bg: '#EDE9FE' },
    { id: 'cloud_devops', label: 'Cloud & DevOps', color: '#EA580C', bg: '#FFEDD5' },
    { id: 'databases', label: 'Databases', color: '#0D9488', bg: '#CCFBF1' },
    { id: 'testing_sec', label: 'Testing & Security', color: '#DC2626', bg: '#FEE2E2' },
    { id: 'design_product', label: 'Design & Product', color: '#DB2777', bg: '#FCE7F3' },
    { id: 'soft_skills', label: 'Leadership & Soft Skills', color: '#475569', bg: '#F1F5F9' }
  ];

  // Each skill: name, category, aliases[], weight (1-3), hours (est. to reach job-ready), adjacent[], resource{title,url,type}
  const SKILLS_DB = [
    // Languages
    { name: 'JavaScript', category: 'languages', aliases: ['js', 'ecmascript', 'es6', 'es2015+'], weight: 2.4, hours: 40, adjacent: ['TypeScript', 'Node.js', 'React'], resource: { title: 'MDN JavaScript Guide', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide', type: 'Docs' } },
    { name: 'TypeScript', category: 'languages', aliases: ['ts'], weight: 2.4, hours: 25, adjacent: ['JavaScript', 'React', 'Node.js'], resource: { title: 'TypeScript Handbook', url: 'https://www.typescriptlang.org/docs/handbook/intro.html', type: 'Docs' } },
    { name: 'Python', category: 'languages', aliases: ['py', 'python3'], weight: 2.6, hours: 45, adjacent: ['SQL', 'FastAPI', 'Pandas'], resource: { title: 'Official Python Tutorial', url: 'https://docs.python.org/3/tutorial/', type: 'Docs' } },
    { name: 'Java', category: 'languages', aliases: ['jdk', 'jvm', 'core java'], weight: 2.4, hours: 50, adjacent: ['Spring Boot', 'Kotlin', 'SQL'], resource: { title: 'Java Dev Roadmap', url: 'https://roadmap.sh/java', type: 'Roadmap' } },
    { name: 'C++', category: 'languages', aliases: ['cpp', 'c/c++'], weight: 2.2, hours: 60, adjacent: ['C', 'Python', 'Data Structures'], resource: { title: 'LearnCpp Guide', url: 'https://www.learncpp.com/', type: 'Guide' } },
    { name: 'C#', category: 'languages', aliases: ['csharp', 'c sharp', '.net core'], weight: 2.2, hours: 45, adjacent: ['.NET', 'SQL Server', 'Azure'], resource: { title: 'Microsoft C# Docs', url: 'https://learn.microsoft.com/en-us/dotnet/csharp/', type: 'Docs' } },
    { name: 'Go', category: 'languages', aliases: ['golang'], weight: 2.3, hours: 35, adjacent: ['Docker', 'Kubernetes', 'Microservices'], resource: { title: 'A Tour of Go', url: 'https://go.dev/tour/', type: 'Interactive' } },
    { name: 'Rust', category: 'languages', aliases: ['rustlang'], weight: 2.1, hours: 55, adjacent: ['C++', 'Go', 'WebAssembly'], resource: { title: 'The Rust Book', url: 'https://doc.rust-lang.org/book/', type: 'Book' } },
    { name: 'Kotlin', category: 'languages', aliases: [], weight: 2.0, hours: 30, adjacent: ['Java', 'Android'], resource: { title: 'Kotlin Docs', url: 'https://kotlinlang.org/docs/home.html', type: 'Docs' } },
    { name: 'Swift', category: 'languages', aliases: ['swiftui'], weight: 2.0, hours: 35, adjacent: ['iOS', 'Objective-C'], resource: { title: 'Swift.org Documentation', url: 'https://www.swift.org/documentation/', type: 'Docs' } },
    { name: 'PHP', category: 'languages', aliases: ['laravel'], weight: 1.8, hours: 30, adjacent: ['MySQL', 'JavaScript'], resource: { title: 'PHP The Right Way', url: 'https://phptherightway.com/', type: 'Guide' } },
    { name: 'Ruby', category: 'languages', aliases: ['ruby on rails', 'rails', 'ror'], weight: 1.9, hours: 35, adjacent: ['PostgreSQL', 'REST APIs'], resource: { title: 'Ruby Guides', url: 'https://guides.rubyonrails.org/', type: 'Docs' } },
    { name: 'SQL', category: 'languages', aliases: ['t-sql', 'pl/sql', 'structured query language', 'sql queries'], weight: 2.5, hours: 25, adjacent: ['PostgreSQL', 'MySQL', 'Data Analysis'], resource: { title: 'SQLBolt Interactive', url: 'https://sqlbolt.com/', type: 'Interactive' } },
    { name: 'R', category: 'languages', aliases: ['r programming', 'rstudio', 'tidyverse'], weight: 1.8, hours: 30, adjacent: ['Python', 'Statistics', 'Data Visualization'], resource: { title: 'R for Data Science', url: 'https://r4ds.hadley.nz/', type: 'Book' } },
    { name: 'Bash / Shell', category: 'languages', aliases: ['bash', 'shell scripting', 'powershell', 'sh', 'zsh', 'cli'], weight: 1.6, hours: 15, adjacent: ['Linux', 'Docker', 'CI/CD'], resource: { title: 'Linux Journey', url: 'https://linuxjourney.com/', type: 'Interactive' } },
    { name: 'HTML5', category: 'languages', aliases: ['html', 'semantic html'], weight: 1.6, hours: 12, adjacent: ['CSS3', 'Accessibility'], resource: { title: 'MDN HTML Guide', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML', type: 'Docs' } },
    { name: 'CSS3', category: 'languages', aliases: ['css', 'scss', 'sass', 'less', 'flexbox', 'css grid'], weight: 1.7, hours: 18, adjacent: ['HTML5', 'Tailwind CSS', 'Responsive Design'], resource: { title: 'web.dev Learn CSS', url: 'https://web.dev/learn/css', type: 'Course' } },
    { name: 'Scala', category: 'languages', aliases: [], weight: 1.8, hours: 40, adjacent: ['Java', 'Apache Spark'], resource: { title: 'Scala Documentation', url: 'https://docs.scala-lang.org/', type: 'Docs' } },

    // Frontend & UI
    { name: 'React', category: 'frontend', aliases: ['react.js', 'reactjs', 'react hooks', 'jsx'], weight: 2.5, hours: 35, adjacent: ['Next.js', 'TypeScript', 'Redux'], resource: { title: 'React Official Learn', url: 'https://react.dev/learn', type: 'Docs' } },
    { name: 'Next.js', category: 'frontend', aliases: ['nextjs', 'next'], weight: 2.2, hours: 22, adjacent: ['React', 'TypeScript', 'SSR'], resource: { title: 'Next.js Learn', url: 'https://nextjs.org/learn', type: 'Course' } },
    { name: 'Vue.js', category: 'frontend', aliases: ['vue', 'vuejs', 'nuxt', 'nuxt.js'], weight: 2.1, hours: 28, adjacent: ['JavaScript', 'React', 'Pinia'], resource: { title: 'Vue.js Guide', url: 'https://vuejs.org/guide/introduction.html', type: 'Docs' } },
    { name: 'Angular', category: 'frontend', aliases: ['angularjs', 'rxjs'], weight: 2.2, hours: 35, adjacent: ['TypeScript', 'RxJS'], resource: { title: 'Angular Tutorials', url: 'https://angular.dev/tutorials', type: 'Docs' } },
    { name: 'Tailwind CSS', category: 'frontend', aliases: ['tailwind', 'tailwindcss'], weight: 1.7, hours: 10, adjacent: ['CSS3', 'Design Systems'], resource: { title: 'Tailwind CSS Docs', url: 'https://tailwindcss.com/docs', type: 'Docs' } },
    { name: 'Redux', category: 'frontend', aliases: ['redux toolkit', 'rtk', 'zustand', 'state management'], weight: 1.7, hours: 14, adjacent: ['React', 'TypeScript'], resource: { title: 'Redux Toolkit Guide', url: 'https://redux-toolkit.js.org/tutorials/overview', type: 'Docs' } },
    { name: 'Web Performance', category: 'frontend', aliases: ['core web vitals', 'lighthouse', 'lazy loading', 'code splitting', 'ssr', 'ssg'], weight: 1.8, hours: 16, adjacent: ['React', 'Next.js'], resource: { title: 'web.dev Performance', url: 'https://web.dev/learn/performance', type: 'Course' } },
    { name: 'Accessibility', category: 'frontend', aliases: ['a11y', 'wcag', 'aria', 'screen readers'], weight: 1.7, hours: 14, adjacent: ['HTML5', 'UI/UX Design'], resource: { title: 'web.dev Accessibility', url: 'https://web.dev/learn/accessibility', type: 'Course' } },
    { name: 'Responsive Design', category: 'frontend', aliases: ['mobile-first', 'media queries', 'cross-browser'], weight: 1.5, hours: 10, adjacent: ['CSS3', 'Tailwind CSS'], resource: { title: 'web.dev Responsive Design', url: 'https://web.dev/learn/design', type: 'Course' } },
    { name: 'React Native', category: 'frontend', aliases: ['expo'], weight: 2.0, hours: 30, adjacent: ['React', 'iOS', 'Android'], resource: { title: 'React Native Docs', url: 'https://reactnative.dev/docs/getting-started', type: 'Docs' } },
    { name: 'Flutter', category: 'frontend', aliases: ['dart'], weight: 2.0, hours: 32, adjacent: ['React Native', 'Android', 'iOS'], resource: { title: 'Flutter Learn', url: 'https://docs.flutter.dev/learn', type: 'Docs' } },
    { name: 'Webpack / Vite', category: 'frontend', aliases: ['webpack', 'vite', 'rollup', 'esbuild', 'bundler'], weight: 1.5, hours: 10, adjacent: ['JavaScript', 'Node.js'], resource: { title: 'Vite Guide', url: 'https://vite.dev/guide/', type: 'Docs' } },
    { name: 'D3.js / Charting', category: 'frontend', aliases: ['d3', 'd3.js', 'chart.js', 'recharts', 'echarts'], weight: 1.6, hours: 18, adjacent: ['JavaScript', 'Data Visualization'], resource: { title: 'D3 Getting Started', url: 'https://d3js.org/getting-started', type: 'Docs' } },
    { name: 'Android', category: 'frontend', aliases: ['jetpack compose', 'android sdk'], weight: 2.1, hours: 40, adjacent: ['Kotlin', 'Java'], resource: { title: 'Android Developers', url: 'https://developer.android.com/courses', type: 'Course' } },
    { name: 'iOS', category: 'frontend', aliases: ['uikit', 'xcode', 'objective-c'], weight: 2.1, hours: 40, adjacent: ['Swift', 'React Native'], resource: { title: 'Apple SwiftUI Tutorials', url: 'https://developer.apple.com/tutorials/swiftui', type: 'Course' } },

    // Backend & APIs
    { name: 'Node.js', category: 'backend', aliases: ['node', 'nodejs'], weight: 2.4, hours: 30, adjacent: ['Express.js', 'TypeScript', 'REST APIs'], resource: { title: 'Node.js Learn', url: 'https://nodejs.org/en/learn', type: 'Docs' } },
    { name: 'Express.js', category: 'backend', aliases: ['express', 'expressjs'], weight: 2.0, hours: 16, adjacent: ['Node.js', 'REST APIs'], resource: { title: 'Express Guide', url: 'https://expressjs.com/en/starter/installing.html', type: 'Docs' } },
    { name: 'NestJS', category: 'backend', aliases: ['nest.js', 'nest'], weight: 1.9, hours: 20, adjacent: ['TypeScript', 'Node.js'], resource: { title: 'NestJS Docs', url: 'https://docs.nestjs.com/', type: 'Docs' } },
    { name: 'Django', category: 'backend', aliases: ['drf', 'django rest framework'], weight: 2.2, hours: 28, adjacent: ['Python', 'PostgreSQL', 'REST APIs'], resource: { title: 'Django Official Tutorial', url: 'https://docs.djangoproject.com/en/stable/intro/tutorial01/', type: 'Docs' } },
    { name: 'FastAPI', category: 'backend', aliases: ['fast api'], weight: 2.2, hours: 18, adjacent: ['Python', 'REST APIs', 'Docker'], resource: { title: 'FastAPI Tutorial', url: 'https://fastapi.tiangolo.com/tutorial/', type: 'Docs' } },
    { name: 'Flask', category: 'backend', aliases: [], weight: 1.8, hours: 16, adjacent: ['Python', 'FastAPI'], resource: { title: 'Flask Quickstart', url: 'https://flask.palletsprojects.com/en/stable/quickstart/', type: 'Docs' } },
    { name: 'Spring Boot', category: 'backend', aliases: ['spring', 'spring framework', 'spring mvc'], weight: 2.3, hours: 35, adjacent: ['Java', 'Microservices', 'REST APIs'], resource: { title: 'Spring Guides', url: 'https://spring.io/guides', type: 'Docs' } },
    { name: '.NET', category: 'backend', aliases: ['asp.net', 'asp.net core', 'dotnet', 'entity framework'], weight: 2.2, hours: 35, adjacent: ['C#', 'Azure', 'SQL Server'], resource: { title: 'ASP.NET Core Docs', url: 'https://learn.microsoft.com/en-us/aspnet/core/', type: 'Docs' } },
    { name: 'REST APIs', category: 'backend', aliases: ['rest', 'restful', 'restful apis', 'rest api', 'openapi', 'swagger', 'api design'], weight: 2.3, hours: 16, adjacent: ['GraphQL', 'Node.js', 'FastAPI'], resource: { title: 'RESTful API Guide', url: 'https://restfulapi.net/', type: 'Guide' } },
    { name: 'GraphQL', category: 'backend', aliases: ['apollo', 'apollo server', 'gql'], weight: 2.0, hours: 18, adjacent: ['REST APIs', 'TypeScript', 'React'], resource: { title: 'GraphQL Learn', url: 'https://graphql.org/learn/', type: 'Docs' } },
    { name: 'gRPC', category: 'backend', aliases: ['protobuf', 'protocol buffers'], weight: 1.7, hours: 16, adjacent: ['Go', 'Microservices'], resource: { title: 'gRPC Docs', url: 'https://grpc.io/docs/', type: 'Docs' } },
    { name: 'Microservices', category: 'backend', aliases: ['microservice', 'distributed systems', 'service-oriented', 'soa', 'event-driven'], weight: 2.3, hours: 30, adjacent: ['Docker', 'Kubernetes', 'Kafka'], resource: { title: 'Microservices.io Patterns', url: 'https://microservices.io/patterns/', type: 'Guide' } },
    { name: 'Kafka', category: 'backend', aliases: ['apache kafka', 'rabbitmq', 'message queue', 'message queues', 'sqs', 'pubsub'], weight: 2.1, hours: 24, adjacent: ['Microservices', 'Distributed Systems'], resource: { title: 'Confluent Kafka 101', url: 'https://developer.confluent.io/courses/', type: 'Course' } },
    { name: 'WebSockets', category: 'backend', aliases: ['websocket', 'socket.io', 'real-time'], weight: 1.6, hours: 12, adjacent: ['Node.js', 'REST APIs'], resource: { title: 'MDN WebSockets API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API', type: 'Docs' } },
    { name: 'System Design', category: 'backend', aliases: ['high availability', 'scalability', 'load balancing', 'caching', 'sharding', 'architecture'], weight: 2.4, hours: 40, adjacent: ['Microservices', 'Redis', 'Kubernetes'], resource: { title: 'System Design Primer', url: 'https://github.com/donnemartin/system-design-primer', type: 'Guide' } },
    { name: 'Data Structures & Algorithms', category: 'backend', aliases: ['data structures', 'algorithms', 'dsa', 'big o', 'problem solving'], weight: 2.0, hours: 50, adjacent: ['Python', 'Java', 'C++'], resource: { title: 'NeetCode Roadmap', url: 'https://neetcode.io/roadmap', type: 'Practice' } },

    // Data & AI/ML
    { name: 'Pandas', category: 'data_ai', aliases: ['dataframe', 'dataframes'], weight: 2.1, hours: 18, adjacent: ['Python', 'NumPy', 'SQL'], resource: { title: 'Pandas Getting Started', url: 'https://pandas.pydata.org/docs/getting_started/index.html', type: 'Docs' } },
    { name: 'NumPy', category: 'data_ai', aliases: ['scipy'], weight: 1.9, hours: 14, adjacent: ['Python', 'Pandas', 'Scikit-learn'], resource: { title: 'NumPy Quickstart', url: 'https://numpy.org/doc/stable/user/quickstart.html', type: 'Docs' } },
    { name: 'Machine Learning', category: 'data_ai', aliases: ['ml', 'supervised learning', 'unsupervised learning', 'predictive modeling', 'feature engineering'], weight: 2.6, hours: 55, adjacent: ['Python', 'Scikit-learn', 'Deep Learning'], resource: { title: 'Google ML Crash Course', url: 'https://developers.google.com/machine-learning/crash-course', type: 'Course' } },
    { name: 'Scikit-learn', category: 'data_ai', aliases: ['sklearn', 'xgboost', 'lightgbm', 'random forest'], weight: 2.2, hours: 22, adjacent: ['Machine Learning', 'Pandas'], resource: { title: 'Scikit-learn Tutorials', url: 'https://scikit-learn.org/stable/tutorial/index.html', type: 'Docs' } },
    { name: 'Deep Learning', category: 'data_ai', aliases: ['neural networks', 'cnn', 'rnn', 'transformers', 'computer vision'], weight: 2.4, hours: 50, adjacent: ['PyTorch', 'TensorFlow', 'Machine Learning'], resource: { title: 'fast.ai Practical DL', url: 'https://course.fast.ai/', type: 'Course' } },
    { name: 'PyTorch', category: 'data_ai', aliases: ['torch'], weight: 2.4, hours: 35, adjacent: ['Deep Learning', 'Python', 'LLMs'], resource: { title: 'PyTorch Tutorials', url: 'https://pytorch.org/tutorials/', type: 'Docs' } },
    { name: 'TensorFlow', category: 'data_ai', aliases: ['keras', 'tf'], weight: 2.1, hours: 35, adjacent: ['Deep Learning', 'PyTorch'], resource: { title: 'TensorFlow Tutorials', url: 'https://www.tensorflow.org/tutorials', type: 'Docs' } },
    { name: 'NLP', category: 'data_ai', aliases: ['natural language processing', 'spacy', 'nltk', 'hugging face', 'huggingface', 'text mining'], weight: 2.3, hours: 35, adjacent: ['LLMs', 'PyTorch', 'Python'], resource: { title: 'Hugging Face NLP Course', url: 'https://huggingface.co/learn/nlp-course', type: 'Course' } },
    { name: 'LLMs & Generative AI', category: 'data_ai', aliases: ['llm', 'llms', 'genai', 'generative ai', 'rag', 'langchain', 'llamaindex', 'prompt engineering', 'openai api', 'gemini api', 'fine-tuning', 'embeddings', 'vector database'], weight: 2.5, hours: 30, adjacent: ['NLP', 'Python', 'PyTorch'], resource: { title: 'DeepLearning.AI Short Courses', url: 'https://www.deeplearning.ai/short-courses/', type: 'Course' } },
    { name: 'Data Analysis', category: 'data_ai', aliases: ['eda', 'exploratory data analysis', 'data analytics', 'business intelligence', 'kpi', 'metrics'], weight: 2.2, hours: 22, adjacent: ['SQL', 'Excel', 'Tableau'], resource: { title: 'Kaggle Learn', url: 'https://www.kaggle.com/learn', type: 'Interactive' } },
    { name: 'Statistics', category: 'data_ai', aliases: ['statistical analysis', 'probability', 'hypothesis testing', 'a/b testing', 'ab testing', 'regression', 'bayesian'], weight: 2.3, hours: 32, adjacent: ['Data Analysis', 'Machine Learning', 'Python'], resource: { title: 'Khan Academy Statistics', url: 'https://www.khanacademy.org/math/statistics-probability', type: 'Course' } },
    { name: 'Data Visualization', category: 'data_ai', aliases: ['matplotlib', 'seaborn', 'plotly', 'dashboards', 'storytelling with data'], weight: 2.0, hours: 16, adjacent: ['Tableau', 'Power BI', 'Pandas'], resource: { title: 'Kaggle Data Visualization', url: 'https://www.kaggle.com/learn/data-visualization', type: 'Interactive' } },
    { name: 'Tableau', category: 'data_ai', aliases: ['looker', 'looker studio'], weight: 2.0, hours: 20, adjacent: ['Power BI', 'SQL', 'Data Visualization'], resource: { title: 'Tableau Free Training', url: 'https://www.tableau.com/learn/training', type: 'Course' } },
    { name: 'Power BI', category: 'data_ai', aliases: ['powerbi', 'dax', 'power query'], weight: 2.0, hours: 20, adjacent: ['Tableau', 'Excel', 'SQL'], resource: { title: 'Microsoft Power BI Learn', url: 'https://learn.microsoft.com/en-us/training/powerplatform/power-bi', type: 'Course' } },
    { name: 'Excel', category: 'data_ai', aliases: ['microsoft excel', 'pivot tables', 'vlookup', 'xlookup', 'google sheets', 'spreadsheets'], weight: 1.7, hours: 14, adjacent: ['SQL', 'Data Analysis', 'Power BI'], resource: { title: 'Excel Easy Guide', url: 'https://www.excel-easy.com/', type: 'Guide' } },
    { name: 'Apache Spark', category: 'data_ai', aliases: ['pyspark', 'spark', 'hadoop', 'big data'], weight: 2.2, hours: 32, adjacent: ['ETL / Data Pipelines', 'Python', 'SQL'], resource: { title: 'Spark Quick Start', url: 'https://spark.apache.org/docs/latest/quick-start.html', type: 'Docs' } },
    { name: 'ETL / Data Pipelines', category: 'data_ai', aliases: ['etl', 'elt', 'data pipeline', 'data pipelines', 'airflow', 'apache airflow', 'dbt', 'data engineering', 'data warehouse'], weight: 2.3, hours: 30, adjacent: ['SQL', 'Apache Spark', 'Snowflake'], resource: { title: 'dbt Learn Courses', url: 'https://learn.getdbt.com/', type: 'Course' } },
    { name: 'MLOps', category: 'data_ai', aliases: ['mlflow', 'kubeflow', 'model deployment', 'model monitoring', 'weights & biases', 'sagemaker'], weight: 2.1, hours: 28, adjacent: ['Docker', 'Kubernetes', 'Machine Learning'], resource: { title: 'Made With ML MLOps', url: 'https://madewithml.com/', type: 'Guide' } },

    // Databases
    { name: 'PostgreSQL', category: 'databases', aliases: ['postgres', 'psql', 'pgvector'], weight: 2.3, hours: 20, adjacent: ['SQL', 'MySQL', 'Database Design'], resource: { title: 'PostgreSQL Tutorial', url: 'https://www.postgresqltutorial.com/', type: 'Guide' } },
    { name: 'MySQL', category: 'databases', aliases: ['mariadb'], weight: 2.0, hours: 16, adjacent: ['SQL', 'PostgreSQL'], resource: { title: 'MySQL Tutorial', url: 'https://dev.mysql.com/doc/refman/8.4/en/tutorial.html', type: 'Docs' } },
    { name: 'MongoDB', category: 'databases', aliases: ['mongo', 'mongoose', 'nosql', 'document db'], weight: 2.0, hours: 18, adjacent: ['Node.js', 'REST APIs'], resource: { title: 'MongoDB University', url: 'https://learn.mongodb.com/', type: 'Course' } },
    { name: 'Redis', category: 'databases', aliases: ['memcached', 'elasticache'], weight: 2.0, hours: 12, adjacent: ['System Design', 'Node.js', 'Docker'], resource: { title: 'Redis University', url: 'https://university.redis.io/', type: 'Course' } },
    { name: 'Snowflake', category: 'databases', aliases: ['bigquery', 'redshift', 'data warehousing', 'databricks'], weight: 2.1, hours: 22, adjacent: ['SQL', 'ETL / Data Pipelines'], resource: { title: 'Snowflake Quickstarts', url: 'https://quickstarts.snowflake.com/', type: 'Guide' } },
    { name: 'Elasticsearch', category: 'databases', aliases: ['opensearch', 'elk', 'kibana'], weight: 1.8, hours: 18, adjacent: ['SQL', 'Monitoring & Logging'], resource: { title: 'Elastic Docs', url: 'https://www.elastic.co/guide/', type: 'Docs' } },
    { name: 'DynamoDB', category: 'databases', aliases: ['cassandra', 'firebase', 'firestore', 'supabase'], weight: 1.8, hours: 15, adjacent: ['AWS', 'NoSQL'], resource: { title: 'AWS DynamoDB Guide', url: 'https://docs.aws.amazon.com/dynamodb/', type: 'Docs' } },
    { name: 'SQL Server', category: 'databases', aliases: ['mssql', 'oracle db', 'sqlite'], weight: 1.8, hours: 16, adjacent: ['SQL', '.NET'], resource: { title: 'SQL Server Tutorial', url: 'https://www.sqlservertutorial.net/', type: 'Guide' } },

    // Cloud & DevOps
    { name: 'AWS', category: 'cloud_devops', aliases: ['amazon web services', 'ec2', 's3', 'lambda', 'rds', 'ecs', 'eks', 'cloudformation', 'iam', 'cloudfront'], weight: 2.5, hours: 40, adjacent: ['Docker', 'Terraform', 'CI/CD'], resource: { title: 'AWS Skill Builder', url: 'https://skillbuilder.aws/', type: 'Course' } },
    { name: 'Azure', category: 'cloud_devops', aliases: ['microsoft azure', 'aks', 'azure devops', 'azure functions'], weight: 2.3, hours: 38, adjacent: ['.NET', 'Docker', 'Terraform'], resource: { title: 'Microsoft Learn Azure', url: 'https://learn.microsoft.com/en-us/azure/', type: 'Course' } },
    { name: 'GCP', category: 'cloud_devops', aliases: ['google cloud', 'google cloud platform', 'gke', 'cloud run', 'vertex ai'], weight: 2.3, hours: 36, adjacent: ['Kubernetes', 'Terraform', 'BigQuery'], resource: { title: 'Google Cloud Skills Boost', url: 'https://www.cloudskillsboost.google/', type: 'Course' } },
    { name: 'Docker', category: 'cloud_devops', aliases: ['containerization', 'containers', 'dockerfile', 'docker compose'], weight: 2.4, hours: 18, adjacent: ['Kubernetes', 'CI/CD', 'Linux'], resource: { title: 'Docker Getting Started', url: 'https://docs.docker.com/get-started/', type: 'Docs' } },
    { name: 'Kubernetes', category: 'cloud_devops', aliases: ['k8s', 'helm', 'openshift', 'container orchestration'], weight: 2.4, hours: 35, adjacent: ['Docker', 'Terraform', 'AWS'], resource: { title: 'Kubernetes Tutorials', url: 'https://kubernetes.io/docs/tutorials/', type: 'Docs' } },
    { name: 'Terraform', category: 'cloud_devops', aliases: ['iac', 'infrastructure as code', 'ansible', 'pulumi'], weight: 2.3, hours: 22, adjacent: ['AWS', 'Kubernetes', 'CI/CD'], resource: { title: 'HashiCorp Terraform Tutorials', url: 'https://developer.hashicorp.com/terraform/tutorials', type: 'Interactive' } },
    { name: 'CI/CD', category: 'cloud_devops', aliases: ['github actions', 'gitlab ci', 'jenkins', 'circleci', 'argo cd', 'argocd', 'build pipelines'], weight: 2.3, hours: 18, adjacent: ['Docker', 'Git', 'Testing'], resource: { title: 'GitHub Actions Docs', url: 'https://docs.github.com/en/actions', type: 'Docs' } },
    { name: 'Git', category: 'cloud_devops', aliases: ['github', 'gitlab', 'bitbucket', 'version control'], weight: 2.0, hours: 10, adjacent: ['CI/CD', 'Agile / Scrum'], resource: { title: 'Learn Git Branching', url: 'https://learngitbranching.js.org/', type: 'Interactive' } },
    { name: 'Linux', category: 'cloud_devops', aliases: ['ubuntu', 'unix', 'centos', 'debian', 'sysadmin'], weight: 2.0, hours: 22, adjacent: ['Bash / Shell', 'Docker', 'Networking'], resource: { title: 'Linux Journey', url: 'https://linuxjourney.com/', type: 'Interactive' } },
    { name: 'Monitoring & Logging', category: 'cloud_devops', aliases: ['prometheus', 'grafana', 'datadog', 'splunk', 'cloudwatch', 'opentelemetry', 'observability', 'sentry', 'new relic'], weight: 2.1, hours: 20, adjacent: ['Kubernetes', 'SRE', 'Elasticsearch'], resource: { title: 'Prometheus Overview', url: 'https://prometheus.io/docs/introduction/overview/', type: 'Docs' } },
    { name: 'Networking', category: 'cloud_devops', aliases: ['tcp/ip', 'dns', 'http', 'https', 'tls', 'ssl', 'vpc', 'nginx', 'reverse proxy', 'cdn'], weight: 1.9, hours: 20, adjacent: ['Linux', 'AWS', 'Security'], resource: { title: 'MDN HTTP Overview', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview', type: 'Docs' } },
    { name: 'Serverless', category: 'cloud_devops', aliases: ['aws lambda', 'cloudflare workers', 'serverless framework'], weight: 1.7, hours: 14, adjacent: ['AWS', 'Node.js'], resource: { title: 'AWS Serverless Land', url: 'https://serverlessland.com/', type: 'Guide' } },

    // Testing & Security
    { name: 'Automated Testing', category: 'testing_sec', aliases: ['unit testing', 'integration testing', 'jest', 'vitest', 'pytest', 'junit', 'mocha', 'tdd', 'test-driven development'], weight: 2.1, hours: 20, adjacent: ['CI/CD', 'E2E Testing'], resource: { title: 'Testing Library Docs', url: 'https://testing-library.com/docs/', type: 'Docs' } },
    { name: 'E2E Testing', category: 'testing_sec', aliases: ['cypress', 'playwright', 'selenium', 'qa automation', 'end-to-end testing'], weight: 1.9, hours: 18, adjacent: ['Automated Testing', 'CI/CD'], resource: { title: 'Playwright Docs', url: 'https://playwright.dev/docs/intro', type: 'Docs' } },
    { name: 'Security & Auth', category: 'testing_sec', aliases: ['oauth', 'oauth2', 'jwt', 'oidc', 'sso', 'rbac', 'owasp', 'cybersecurity', 'appsec', 'penetration testing', 'soc 2', 'encryption'], weight: 2.2, hours: 25, adjacent: ['REST APIs', 'Networking', 'IAM'], resource: { title: 'OWASP Top 10', url: 'https://owasp.org/www-project-top-ten/', type: 'Guide' } },
    { name: 'Performance Testing', category: 'testing_sec', aliases: ['load testing', 'k6', 'jmeter', 'benchmarking'], weight: 1.6, hours: 14, adjacent: ['Automated Testing', 'Monitoring & Logging'], resource: { title: 'Grafana k6 Docs', url: 'https://grafana.com/docs/k6/latest/', type: 'Docs' } },
    { name: 'SIEM & Threat Detection', category: 'testing_sec', aliases: ['siem', 'ids', 'ips', 'incident response', 'vulnerability assessment', 'wireshark', 'burp suite', 'nmap'], weight: 2.1, hours: 30, adjacent: ['Security & Auth', 'Networking', 'Linux'], resource: { title: 'TryHackMe Learning Paths', url: 'https://tryhackme.com/paths', type: 'Interactive' } },

    // Design & Product
    { name: 'Figma', category: 'design_product', aliases: ['sketch', 'adobe xd'], weight: 2.2, hours: 18, adjacent: ['UI/UX Design', 'Prototyping', 'Design Systems'], resource: { title: 'Figma Learn', url: 'https://help.figma.com/hc/en-us/categories/360002051613', type: 'Course' } },
    { name: 'UI/UX Design', category: 'design_product', aliases: ['ux', 'ui design', 'ux design', 'interaction design', 'information architecture', 'user flows', 'wireframing', 'wireframes'], weight: 2.3, hours: 30, adjacent: ['Figma', 'User Research', 'Prototyping'], resource: { title: 'Laws of UX', url: 'https://lawsofux.com/', type: 'Guide' } },
    { name: 'Prototyping', category: 'design_product', aliases: ['interactive prototypes', 'mockups', 'high-fidelity'], weight: 1.8, hours: 14, adjacent: ['Figma', 'UI/UX Design'], resource: { title: 'Figma Prototyping Guide', url: 'https://help.figma.com/hc/en-us/articles/360040314193-Guide-to-prototyping-in-Figma', type: 'Docs' } },
    { name: 'User Research', category: 'design_product', aliases: ['usability testing', 'user interviews', 'personas', 'journey mapping', 'ux research'], weight: 2.1, hours: 22, adjacent: ['UI/UX Design', 'Product Strategy'], resource: { title: 'NN/g UX Articles', url: 'https://www.nngroup.com/articles/', type: 'Guide' } },
    { name: 'Design Systems', category: 'design_product', aliases: ['component library', 'storybook', 'design tokens', 'style guide'], weight: 2.0, hours: 20, adjacent: ['Figma', 'React', 'Accessibility'], resource: { title: 'Design Systems Handbook', url: 'https://www.designbetter.co/design-systems-handbook', type: 'Book' } },
    { name: 'Product Strategy', category: 'design_product', aliases: ['product management', 'roadmapping', 'product roadmap', 'prd', 'prioritization', 'okr', 'okrs', 'go-to-market', 'gtm', 'discovery'], weight: 2.4, hours: 25, adjacent: ['Agile / Scrum', 'Data Analysis', 'Stakeholder Management'], resource: { title: 'SVPG Product Articles', url: 'https://www.svpg.com/articles/', type: 'Guide' } },
    { name: 'Agile / Scrum', category: 'design_product', aliases: ['agile', 'scrum', 'kanban', 'sprint planning', 'jira', 'confluence', 'linear'], weight: 1.8, hours: 10, adjacent: ['Product Strategy', 'Cross-functional Collaboration'], resource: { title: 'Scrum Guide', url: 'https://scrumguides.org/scrum-guide.html', type: 'Guide' } },
    { name: 'SEO & Growth', category: 'design_product', aliases: ['seo', 'google analytics', 'ga4', 'mixpanel', 'amplitude', 'funnel analysis', 'conversion optimization'], weight: 1.7, hours: 16, adjacent: ['Data Analysis', 'Statistics'], resource: { title: 'Google Analytics Academy', url: 'https://skillshop.withgoogle.com/', type: 'Course' } },

    // Soft Skills & Leadership
    { name: 'Communication', category: 'soft_skills', aliases: ['written communication', 'verbal communication', 'presentation', 'presentations', 'executive communication', 'storytelling', 'technical writing', 'documentation'], weight: 1.7, hours: 12, adjacent: ['Stakeholder Management', 'Cross-functional Collaboration'], resource: { title: 'Google Technical Writing', url: 'https://developers.google.com/tech-writing', type: 'Course' } },
    { name: 'Cross-functional Collaboration', category: 'soft_skills', aliases: ['collaboration', 'teamwork', 'cross-functional', 'pair programming', 'code review', 'code reviews'], weight: 1.6, hours: 10, adjacent: ['Communication', 'Agile / Scrum'], resource: { title: 'Atlassian Team Playbook', url: 'https://www.atlassian.com/team-playbook', type: 'Guide' } },
    { name: 'Leadership & Mentoring', category: 'soft_skills', aliases: ['leadership', 'mentoring', 'mentorship', 'coaching', 'tech lead', 'people management', 'hiring', 'team lead'], weight: 1.9, hours: 20, adjacent: ['Stakeholder Management', 'Project Management'], resource: { title: 'The Manager\'s Path Notes', url: 'https://roadmap.sh/engineering-manager', type: 'Roadmap' } },
    { name: 'Stakeholder Management', category: 'soft_skills', aliases: ['stakeholders', 'client facing', 'customer focus', 'negotiation', 'alignment'], weight: 1.7, hours: 12, adjacent: ['Communication', 'Product Strategy'], resource: { title: 'MindTools Stakeholder Guide', url: 'https://www.mindtools.com/aol0rms/stakeholder-analysis', type: 'Guide' } },
    { name: 'Project Management', category: 'soft_skills', aliases: ['delivery', 'roadmap execution', 'risk management', 'resource planning', 'scoping'], weight: 1.6, hours: 16, adjacent: ['Agile / Scrum', 'Leadership & Mentoring'], resource: { title: 'Google PM Foundations', url: 'https://www.coursera.org/professional-certificates/google-project-management', type: 'Course' } },
    { name: 'Analytical Thinking', category: 'soft_skills', aliases: ['critical thinking', 'troubleshooting', 'debugging', 'root cause analysis', 'attention to detail'], weight: 1.5, hours: 10, adjacent: ['Data Analysis', 'Data Structures & Algorithms'], resource: { title: 'First Principles Thinking', url: 'https://fs.blog/first-principles/', type: 'Guide' } }
  ];

  // Curated job catalog for live career recommendations
  const JOB_ROLES = [
    {
      id: 'fullstack-eng',
      title: 'Full-Stack Software Engineer',
      track: 'Engineering',
      level: 'Mid-Senior',
      salary: '$115k – $165k',
      demand: 'Very High',
      description: 'Design and ship end-to-end web features across modern frontend frameworks, scalable backend APIs, relational databases, and cloud deployments.',
      required: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'REST APIs', 'PostgreSQL', 'Git', 'Automated Testing'],
      preferred: ['Next.js', 'Docker', 'AWS', 'CI/CD', 'Redis', 'GraphQL', 'System Design', 'Cross-functional Collaboration']
    },
    {
      id: 'frontend-eng',
      title: 'Frontend Engineer',
      track: 'Engineering',
      level: 'Mid',
      salary: '$100k – $148k',
      demand: 'High',
      description: 'Craft fast, accessible, responsive user interfaces with strong component architecture, state management, and modern frontend tooling.',
      required: ['JavaScript', 'TypeScript', 'React', 'HTML5', 'CSS3', 'Responsive Design', 'Git'],
      preferred: ['Next.js', 'Tailwind CSS', 'Web Performance', 'Accessibility', 'Redux', 'E2E Testing', 'Design Systems', 'Figma']
    },
    {
      id: 'backend-eng',
      title: 'Backend Software Engineer',
      track: 'Engineering',
      level: 'Mid-Senior',
      salary: '$118k – $170k',
      demand: 'Very High',
      description: 'Architect reliable APIs, microservices, data models, and low-latency distributed systems built for high availability and scale.',
      required: ['Python', 'SQL', 'REST APIs', 'PostgreSQL', 'Microservices', 'Docker', 'Git', 'Automated Testing'],
      preferred: ['Go', 'Java', 'Spring Boot', 'Kafka', 'Redis', 'Kubernetes', 'AWS', 'System Design', 'Security & Auth']
    },
    {
      id: 'data-analyst',
      title: 'Data Analyst',
      track: 'Data & AI',
      level: 'Entry-Mid',
      salary: '$75k – $112k',
      demand: 'High',
      description: 'Turn raw business data into actionable dashboards, KPI reports, and experimentation insights that guide product and executive decisions.',
      required: ['SQL', 'Excel', 'Data Analysis', 'Data Visualization', 'Statistics', 'Communication'],
      preferred: ['Python', 'Pandas', 'Tableau', 'Power BI', 'SEO & Growth', 'Stakeholder Management', 'ETL / Data Pipelines']
    },
    {
      id: 'data-scientist',
      title: 'Data Scientist',
      track: 'Data & AI',
      level: 'Mid-Senior',
      salary: '$122k – $178k',
      demand: 'Very High',
      description: 'Build predictive models, design A/B experiments, and partner with product teams to embed machine learning insights into core workflows.',
      required: ['Python', 'SQL', 'Machine Learning', 'Statistics', 'Pandas', 'NumPy', 'Scikit-learn'],
      preferred: ['Deep Learning', 'PyTorch', 'Data Visualization', 'Apache Spark', 'Tableau', 'LLMs & Generative AI', 'Communication']
    },
    {
      id: 'ml-engineer',
      title: 'Machine Learning / AI Engineer',
      track: 'Data & AI',
      level: 'Mid-Senior',
      salary: '$138k – $205k',
      demand: 'Explosive',
      description: 'Train, evaluate, deploy, and monitor production ML and LLM systems including RAG pipelines, inference APIs, and scalable training infrastructure.',
      required: ['Python', 'Machine Learning', 'Deep Learning', 'PyTorch', 'LLMs & Generative AI', 'Docker', 'FastAPI'],
      preferred: ['NLP', 'MLOps', 'Kubernetes', 'AWS', 'SQL', 'CI/CD', 'System Design', 'TensorFlow']
    },
    {
      id: 'data-engineer',
      title: 'Data Engineer',
      track: 'Data & AI',
      level: 'Mid-Senior',
      salary: '$120k – $172k',
      demand: 'Very High',
      description: 'Design resilient ETL/ELT pipelines, cloud data warehouses, and high-throughput streaming architectures powering analytics and ML.',
      required: ['Python', 'SQL', 'ETL / Data Pipelines', 'PostgreSQL', 'Snowflake', 'AWS', 'Git'],
      preferred: ['Apache Spark', 'Kafka', 'Docker', 'Terraform', 'CI/CD', 'Linux', 'Data Analysis']
    },
    {
      id: 'devops-sre',
      title: 'DevOps / Site Reliability Engineer',
      track: 'Cloud & Infra',
      level: 'Mid-Senior',
      salary: '$125k – $180k',
      demand: 'High',
      description: 'Automate infrastructure, CI/CD release pipelines, container orchestration, and observability to keep production systems fast and resilient.',
      required: ['Linux', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'AWS', 'Bash / Shell', 'Git'],
      preferred: ['Monitoring & Logging', 'Python', 'Go', 'Networking', 'Security & Auth', 'GCP', 'Azure']
    },
    {
      id: 'cloud-architect',
      title: 'Cloud Solutions Architect',
      track: 'Cloud & Infra',
      level: 'Senior',
      salary: '$148k – $210k',
      demand: 'High',
      description: 'Lead multi-region cloud migrations, define reference architectures, enforce security governance, and align technical strategy with business goals.',
      required: ['AWS', 'System Design', 'Networking', 'Security & Auth', 'Terraform', 'Microservices', 'Stakeholder Management'],
      preferred: ['Azure', 'GCP', 'Kubernetes', 'CI/CD', 'Monitoring & Logging', 'Leadership & Mentoring', 'Communication']
    },
    {
      id: 'product-designer',
      title: 'Product Designer (UI/UX)',
      track: 'Design & Product',
      level: 'Mid',
      salary: '$98k – $145k',
      demand: 'High',
      description: 'Own end-to-end user experience from discovery research and wireframing through polished Figma prototypes and scalable design systems.',
      required: ['Figma', 'UI/UX Design', 'Prototyping', 'User Research', 'Design Systems', 'Communication'],
      preferred: ['Accessibility', 'HTML5', 'CSS3', 'Responsive Design', 'Cross-functional Collaboration', 'Data Analysis', 'SEO & Growth']
    },
    {
      id: 'product-manager',
      title: 'Technical Product Manager',
      track: 'Design & Product',
      level: 'Mid-Senior',
      salary: '$122k – $178k',
      demand: 'High',
      description: 'Define product vision, prioritize roadmaps with data, write clear specs, and rally engineering and design teams to deliver measurable impact.',
      required: ['Product Strategy', 'Agile / Scrum', 'Data Analysis', 'Stakeholder Management', 'Communication', 'User Research'],
      preferred: ['SQL', 'REST APIs', 'Statistics', 'SEO & Growth', 'UI/UX Design', 'Leadership & Mentoring', 'Project Management']
    },
    {
      id: 'cybersecurity-eng',
      title: 'Cybersecurity Engineer',
      track: 'Security & QA',
      level: 'Mid-Senior',
      salary: '$120k – $175k',
      demand: 'Very High',
      description: 'Protect cloud infrastructure and web applications through threat modeling, vulnerability assessments, IAM hardening, and incident response.',
      required: ['Security & Auth', 'SIEM & Threat Detection', 'Networking', 'Linux', 'Python', 'AWS'],
      preferred: ['Bash / Shell', 'Docker', 'Kubernetes', 'Terraform', 'Monitoring & Logging', 'CI/CD', 'Communication']
    },
    {
      id: 'qa-automation',
      title: 'QA Automation Engineer / SDET',
      track: 'Security & QA',
      level: 'Mid',
      salary: '$92k – $138k',
      demand: 'Steady',
      description: 'Build reliable end-to-end, API, and performance test frameworks integrated into CI/CD pipelines to prevent regressions before release.',
      required: ['Automated Testing', 'E2E Testing', 'JavaScript', 'REST APIs', 'Git', 'CI/CD', 'Analytical Thinking'],
      preferred: ['TypeScript', 'Python', 'Performance Testing', 'SQL', 'Docker', 'Agile / Scrum', 'Communication']
    },
    {
      id: 'mobile-eng',
      title: 'Mobile App Engineer',
      track: 'Engineering',
      level: 'Mid',
      salary: '$110k – $160k',
      demand: 'High',
      description: 'Build smooth, offline-resilient iOS and Android applications with crisp UI animations, robust state management, and native integrations.',
      required: ['React Native', 'JavaScript', 'TypeScript', 'REST APIs', 'Git', 'Responsive Design'],
      preferred: ['React', 'iOS', 'Android', 'Swift', 'Kotlin', 'Automated Testing', 'CI/CD', 'Accessibility']
    }
  ];

  // Realistic sample resumes
  const SAMPLE_RESUMES = [
    {
      id: 'sample-fullstack',
      label: 'Aarav Mehta — Full-Stack Developer (3.5 yrs)',
      text: `AARAV MEHTA
Bengaluru, India | aarav.mehta@email.com | +91 98765 43210 | linkedin.com/in/aaravmehta | github.com/aaravmehta

SUMMARY
Results-driven Full-Stack Software Engineer with 3.5+ years of experience designing, building, and scaling modern web applications using React, TypeScript, Node.js, and PostgreSQL. Passionate about clean architecture, fast UX, and reliable CI/CD delivery.

SKILLS
Languages: JavaScript (ES6+), TypeScript, Python, SQL, HTML5, CSS3
Frontend: React, Next.js, Tailwind CSS, Redux Toolkit, Responsive Design, Accessibility
Backend: Node.js, Express.js, REST APIs, GraphQL, JWT/OAuth2 Authentication
Databases: PostgreSQL, MongoDB, Redis
Cloud & DevOps: Docker, AWS (S3, EC2, Lambda), GitHub Actions, Git, Linux
Testing & Collaboration: Jest, Cypress, Agile/Scrum, Code Reviews, Cross-functional Collaboration

EXPERIENCE
Software Engineer II — PulseCart Technologies | Jun 2024 – Present
- Led the migration of a legacy merchant dashboard to React, TypeScript, and Next.js, reducing page load time by 42% and improving Core Web Vitals scores from 58 to 94.
- Engineered high-throughput REST APIs with Node.js, Express.js, and PostgreSQL serving 1.2M+ daily requests at 99.95% uptime.
- Implemented Redis caching for product catalog queries, cutting average p95 API latency from 480ms to 110ms.
- Automated build, lint, Jest unit tests, and Cypress E2E testing in GitHub Actions, reducing production regressions by 35%.
- Mentored 2 junior developers through weekly pair programming and constructive code reviews.

Software Engineer I — FinBridge Labs | Jul 2022 – May 2024
- Built reusable UI component libraries in React and Tailwind CSS used across 4 customer-facing financial portals.
- Designed JWT and OAuth2 role-based authentication flows aligned with OWASP security best practices.
- Containerized backend microservices with Docker and deployed staging environments on AWS EC2 and S3.
- Collaborated closely with product managers and designers in two-week Scrum sprints to deliver 18+ features ahead of schedule.

PROJECTS
SmartHire Kanban (Open Source)
- Built a full-stack job tracking web app with Next.js, PostgreSQL, Prisma, and drag-and-drop workflows; gained 240+ GitHub stars.
Real-Time Docs Collab
- Developed a collaborative markdown editor using Node.js, WebSockets, and Redis Pub/Sub supporting 50+ concurrent editors.

EDUCATION
B.Tech in Computer Science & Engineering — RV College of Engineering | 2018 – 2022 | CGPA: 8.6/10`
    },
    {
      id: 'sample-data',
      label: 'Priya Nair — Data Analyst (2.5 yrs)',
      text: `PRIYA NAIR
Mumbai, India | priya.nair@email.com | +91 91234 56789 | linkedin.com/in/priyanair | github.com/priyanair-data

SUMMARY
Detail-oriented Data Analyst with 2.5 years of experience transforming complex e-commerce and SaaS datasets into executive dashboards, A/B testing insights, and forecasting models using SQL, Python, Tableau, and Power BI.

TECHNICAL SKILLS
Analytics & BI: SQL, Excel (Pivot Tables, XLOOKUP), Tableau, Power BI (DAX), Google Analytics (GA4), Looker Studio
Programming: Python, Pandas, NumPy, Matplotlib, Seaborn, Scikit-learn
Core Strengths: Data Analysis, Exploratory Data Analysis (EDA), Statistics, Hypothesis Testing, A/B Testing, Stakeholder Management, Data Visualization, Storytelling with Data

EXPERIENCE
Data Analyst — ShopNova Retail | Jan 2024 – Present
- Owned weekly executive KPI dashboards in Tableau and Power BI tracking $18M+ quarterly GMV, churn, and cohort retention.
- Wrote optimized SQL queries across 40M+ transaction rows to uncover checkout drop-off drivers, helping product teams increase conversion by 11%.
- Designed and analyzed 14 A/B experiments using Python and statistical hypothesis testing, driving a 7% uplift in average order value.
- Partnered with marketing and engineering stakeholders to build automated reporting workflows that saved 12 hours per week.

Junior Business Analyst — Crestline Consulting | Aug 2022 – Dec 2023
- Cleaned, merged, and analyzed client sales datasets using Python (Pandas, NumPy) and Excel to deliver quarterly pricing recommendations.
- Built interactive customer segmentation visuals with Plotly and presented findings to VP-level clients.
- Created standardized SQL reporting templates that cut ad-hoc request turnaround time by 40%.

PROJECTS
Customer Churn Predictor
- Built a binary classification model using Scikit-learn (Random Forest & Logistic Regression) achieving 0.84 ROC-AUC and surfaced top churn indicators in an interactive dashboard.
Retail Demand Forecast
- Performed time-series decomposition and EDA on 3 years of store-level sales data using Pandas and Matplotlib.

EDUCATION
B.Sc. in Statistics & Data Science — University of Mumbai | 2019 – 2022 | First Class with Distinction`
    },
    {
      id: 'sample-designer',
      label: 'Maya Patel — Product Designer (4 yrs)',
      text: `MAYA PATEL
San Francisco, CA | maya.patel@email.com | (415) 555-0192 | mayapatel.design | linkedin.com/in/mayapatel

SUMMARY
User-centered Product Designer with 4 years of experience designing B2B SaaS workflows, mobile experiences, and scalable design systems. Strong track record pairing qualitative user research with quantitative funnel data to ship intuitive products.

SKILLS
Design: Figma, UI/UX Design, Wireframing, Interactive Prototyping, Design Systems, Information Architecture, Responsive Design, Accessibility (WCAG)
Research & Strategy: User Research, Usability Testing, User Interviews, Journey Mapping, Personas, Product Strategy, Agile/Scrum
Technical: HTML5, CSS3, Storybook, Basic JavaScript, Mixpanel, GA4
Soft Skills: Cross-functional Collaboration, Stakeholder Management, Communication, Mentoring

EXPERIENCE
Senior Product Designer — FlowLedger SaaS | Mar 2024 – Present
- Redesigned core invoicing and approval workflows in Figma, reducing time-to-complete tasks by 38% and support tickets by 24%.
- Architected and maintained a multi-brand design system (120+ Figma components & design tokens) adopted by 5 product squads.
- Conducted 30+ user interviews and moderated usability tests every quarter to validate prototypes before engineering handoff.
- Collaborated closely with frontend engineers to audit WCAG AA accessibility and visual QA in Storybook.

Product Designer — BrightPath Health | Jun 2022 – Feb 2024
- Designed end-to-end patient onboarding flows for iOS and web, lifting day-7 activation rate from 49% to 68%.
- Created interactive high-fidelity prototypes and mapped full customer journeys across clinics and patients.
- Partnered with PMs to analyze Mixpanel funnels and prioritize Q1–Q4 UX roadmap improvements.

EDUCATION
B.Des in Interaction Design — California College of the Arts | 2018 – 2022`
    }
  ];

  // Realistic sample JDs for quick comparison
  const SAMPLE_JDS = [
    {
      id: 'jd-senior-fullstack',
      title: 'Senior Full-Stack Engineer (Cloud & AI)',
      company: 'Horizon Cloud Labs',
      text: `Senior Full-Stack Engineer — Horizon Cloud Labs

About the Role
We are seeking a Senior Full-Stack Engineer with 4+ years of experience to build next-generation developer productivity tools powered by modern web technologies and AI workflows.

Required Qualifications
- 4+ years of professional experience building web applications with TypeScript, JavaScript, and React (Next.js preferred).
- Strong backend engineering experience with Node.js, REST APIs, and PostgreSQL.
- Hands-on experience designing scalable Microservices and caching layers with Redis.
- Proficiency with Docker, Kubernetes, AWS (ECS/EKS, S3, Lambda), and automated CI/CD pipelines (GitHub Actions).
- Solid foundation in Automated Testing (Jest, Playwright/Cypress), Security & Auth (OAuth2, JWT, OWASP), and Git.
- Strong System Design skills and experience mentoring junior engineers.

Preferred Qualifications
- Familiarity with LLMs & Generative AI integrations (RAG, embeddings, OpenAI/Gemini APIs).
- Experience with GraphQL, Terraform, and Monitoring & Logging (Prometheus, Grafana, or Datadog).
- Track record of strong Cross-functional Collaboration and Executive Communication in Agile/Scrum teams.`
    },
    {
      id: 'jd-ml-eng',
      title: 'Applied AI / Machine Learning Engineer',
      company: 'NovaMind AI',
      text: `Applied AI / Machine Learning Engineer — NovaMind AI

About the Role
Join our applied AI team to design, fine-tune, evaluate, and ship LLM-powered products and predictive ML pipelines serving millions of users.

Required Skills
- 3+ years of experience with Python, SQL, Machine Learning, and Deep Learning.
- Production experience with PyTorch and NLP / LLMs & Generative AI (RAG, LangChain, prompt engineering, embeddings).
- Experience serving models behind FastAPI REST APIs containerized with Docker.
- Strong Statistics, feature engineering, and experiment evaluation fundamentals.
- Hands-on MLOps experience (model monitoring, CI/CD, evaluation pipelines).

Preferred Skills
- Experience with Kubernetes, AWS or GCP, and Apache Spark for large-scale data pipelines.
- Familiarity with Scikit-learn, Vector Databases, and Redis.
- Clear Communication and Stakeholder Management skills.`
    },
    {
      id: 'jd-data-sci',
      title: 'Senior Data Scientist',
      company: 'MetricPulse Analytics',
      text: `Senior Data Scientist — MetricPulse Analytics

What You'll Do
Partner with product, growth, and engineering teams to build predictive models, uncover revenue opportunities, and run rigorous experimentation.

Requirements
- 3+ years of experience in Data Science or Data Analysis with strong Python and SQL mastery.
- Deep proficiency in Pandas, NumPy, Scikit-learn, Machine Learning, and Statistics (hypothesis testing, A/B testing, regression).
- Proven experience communicating insights via Data Visualization, Tableau or Power BI, and executive storytelling.
- Experience working with ETL / Data Pipelines (dbt, Airflow) and cloud data warehouses like Snowflake or BigQuery.

Nice to Have
- Deep Learning (PyTorch or TensorFlow) or NLP experience.
- Experience with Apache Spark and MLOps model deployment.
- Strong Stakeholder Management and Cross-functional Collaboration.`
    },
    {
      id: 'jd-devops',
      title: 'DevOps / Platform Engineer',
      company: 'ScaleGrid Systems',
      text: `DevOps / Platform Engineer — ScaleGrid Systems

Requirements
- 3+ years managing production Linux infrastructure on AWS or GCP.
- Strong hands-on expertise in Docker, Kubernetes, Terraform (Infrastructure as Code), and CI/CD (GitHub Actions, Argo CD).
- Proficiency in Bash / Shell scripting and Python or Go automation.
- Solid understanding of Networking (TCP/IP, DNS, TLS, Nginx), Monitoring & Logging (Prometheus, Grafana, Datadog), and Security & Auth.

Preferred
- Experience with Microservices, Kafka, Redis, and PostgreSQL operations.
- Strong Communication and Incident Response skills.`
    }
  ];

  // Strong action verbs for bullet quality audit
  const STRONG_ACTION_VERBS = [
    'accelerated', 'achieved', 'architected', 'automated', 'built', 'championed',
    'collaborated', 'consolidated', 'created', 'cut', 'decreased', 'delivered',
    'deployed', 'designed', 'developed', 'directed', 'drove', 'eliminated',
    'enabled', 'engineered', 'established', 'executed', 'expanded', 'improved',
    'increased', 'initiated', 'integrated', 'launched', 'led', 'lifted', 'maintained',
    'mentored', 'migrated', 'modernized', 'negotiated', 'optimized', 'orchestrated',
    'owned', 'partnered', 'pioneered', 'presented', 'published', 'redesigned',
    'reduced', 'refactored', 'reengineered', 'resolved', 'revamped', 'scaled',
    'shipped', 'simplified', 'spearheaded', 'standardized', 'streamlined',
    'strengthened', 'transformed', 'unified', 'validated', 'wrote', 'conducted',
    'analyzed', 'uncovered', 'modeled', 'forecasted', 'containerized', 'hardened',
    'authored', 'implemented', 'boosted', 'generated', 'saved', 'solved', 'parsed'
  ];

  const WEAK_PHRASES = [
    'responsible for', 'duties included', 'helped with', 'worked on', 'assisted in',
    'tasked with', 'hard worker', 'team player', 'go-getter', 'synergy',
    'think outside the box', 'detail oriented professional', 'results-oriented professional',
    'passionate individual', 'references available upon request', 'objective:'
  ];

  const STOPWORDS = new Set([
    'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'have', 'in',
    'is', 'it', 'of', 'on', 'or', 'that', 'the', 'to', 'was', 'were', 'will', 'with',
    'we', 'you', 'your', 'our', 'their', 'this', 'these', 'those', 'into', 'across',
    'over', 'under', 'about', 'after', 'before', 'between', 'during', 'through', 'using',
    'used', 'use', 'work', 'working', 'experience', 'experienced', 'years', 'year',
    'strong', 'solid', 'good', 'great', 'high', 'skills', 'skill', 'ability', 'including',
    'such', 'plus', 'bonus', 'preferred', 'required', 'requirements', 'qualifications',
    'role', 'team', 'teams', 'company', 'build', 'building', 'new', 'well', 'also', 'can',
    'more', 'most', 'very', 'all', 'any', 'both', 'each', 'who', 'what', 'when', 'where',
    'why', 'how', 'not', 'but', 'if', 'than', 'then', 'up', 'out', 'per', 'via', 'etc',
    'like', 'help', 'looking', 'seeking', 'join', 'must', 'should', 'nice', 'hands',
    'knowledge', 'familiarity', 'understanding', 'proficiency', 'proven', 'track', 'record',
    'excellent', 'degree', 'bachelor', 'master', 'bs', 'ms', 'related', 'field', 'minimum'
  ]);

  global.ResumeIQ = global.ResumeIQ || {};
  global.ResumeIQ.data = {
    SKILL_CATEGORIES,
    SKILLS_DB,
    JOB_ROLES,
    SAMPLE_RESUMES,
    SAMPLE_JDS,
    STRONG_ACTION_VERBS,
    WEAK_PHRASES,
    STOPWORDS
  };
})(window);
