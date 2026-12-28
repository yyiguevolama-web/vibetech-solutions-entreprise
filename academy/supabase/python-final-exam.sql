-- VibeTech Academy — banque officielle de 20 questions pour le parcours Python.
-- À exécuter une seule fois dans Supabase SQL Editor après le déploiement du système de certification.
-- Les réponses correctes restent stockées côté serveur ; academy_get_final_exam les retire avant affichage.
with target_course as (
  select id
  from public.academy_courses
  where title = 'Programmation Python — De débutant à autonome'
  order by created_at desc
  limit 1
)
insert into public.academy_quizzes (course_id, title, questions, passing_score)
select
  target_course.id,
  'Examen final — Programmation Python',
  $questions$[{"question":"Quelle instruction affiche un texte dans la console ?","options":["input()","print()","type()","len()"],"correct_index":1},{"question":"Quel type représente une suite de caractères ?","options":["int","float","str","bool"],"correct_index":2},{"question":"Quel opérateur teste l’égalité de deux valeurs ?","options":["=","==","!=","//"],"correct_index":1},{"question":"Quelle structure permet d’exécuter un bloc si une condition est vraie ?","options":["for","def","if","import"],"correct_index":2},{"question":"Que produit range(3) dans une boucle ?","options":["0, 1, 2","1, 2, 3","0, 1, 2, 3","3 uniquement"],"correct_index":0},{"question":"Quel mot-clé définit une fonction ?","options":["function","func","def","return"],"correct_index":2},{"question":"Quel mot-clé renvoie une valeur depuis une fonction ?","options":["break","return","yield","pass"],"correct_index":1},{"question":"Quel type Python est modifiable et conserve l’ordre ?","options":["tuple","str","list","frozenset"],"correct_index":2},{"question":"Comment accéder au premier élément de la liste valeurs ?","options":["valeurs[1]","valeurs[0]","valeurs[-0]","valeurs.first()"],"correct_index":1},{"question":"Quel est le résultat de len([4, 8, 12]) ?","options":["2","3","4","12"],"correct_index":1},{"question":"Quel type associe des clés à des valeurs ?","options":["set","dict","tuple","bool"],"correct_index":1},{"question":"Quelle méthode ajoute un élément à la fin d’une liste ?","options":["add()","insert_end()","append()","push()"],"correct_index":2},{"question":"Quel bloc permet de gérer une exception ?","options":["if/else","try/except","for/in","with/as"],"correct_index":1},{"question":"Quelle instruction ouvre un fichier en mode lecture texte ?","options":["open('fichier.txt', 'r')","read('fichier.txt')","file('fichier.txt')","open('fichier.txt', 'x')"],"correct_index":0},{"question":"Pourquoi utiliser with open(...) ?","options":["Pour accélérer toujours le processeur","Pour fermer automatiquement le fichier à la fin du bloc","Pour convertir le fichier en JSON","Pour ignorer les erreurs"],"correct_index":1},{"question":"Que signifie l’héritage en programmation orientée objet ?","options":["Une classe réutilise ou spécialise une autre classe","Une fonction appelle toujours une API","Une variable devient globale","Un objet est supprimé"],"correct_index":0},{"question":"Quel est le rôle de __init__ dans une classe ?","options":["Détruire l’objet","Initialiser un nouvel objet","Afficher automatiquement tous les attributs","Importer un module"],"correct_index":1},{"question":"Quelle commande installe généralement un paquet avec pip ?","options":["python install paquet","pip get paquet","python -m pip install paquet","pip run paquet"],"correct_index":2},{"question":"Quel module standard permet de travailler avec des données JSON ?","options":["csv","json","math","random"],"correct_index":1},{"question":"Quel est l’objectif principal d’un test unitaire ?","options":["Tester une petite unité de code isolément","Mesurer la vitesse d’Internet","Publier une application","Créer une base de données"],"correct_index":0}]$questions$::jsonb,
  80
from target_course
where not exists (
  select 1 from public.academy_quizzes q
  where q.course_id = target_course.id
);
