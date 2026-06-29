import os
import random
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.conf import settings
from PIL import Image, ImageDraw, ImageColor

from accounts.models import Follow
from posts.models import Post, Comment, Like
from notifications.models import Notification

User = get_user_model()

# Vibrant HSL palettes translated to RGB
VIBRANT_COLORS = [
    (255, 99, 132),   # Pinkish-red
    (54, 162, 235),   # Bright blue
    (255, 206, 86),   # Yellow
    (75, 192, 192),   # Turquoise
    (153, 102, 255),  # Purple
    (255, 159, 64),   # Orange
    (233, 30, 99),    # Magenta
    (33, 150, 243),   # Blue
    (0, 150, 136),    # Teal
    (156, 39, 176),   # Violet
    (139, 195, 74),   # Light Green
    (255, 87, 34),    # Deep Orange
]

class Command(BaseCommand):
    help = 'Seeds database with 15 users, 50 posts, 100 comments, random follows, and likes'

    def handle(self, *args, **options):
        self.stdout.write(self.style.WARNING("Clearing existing non-superuser data..."))
        
        # Deleting existing seed data while keeping superusers intact
        User.objects.filter(is_superuser=False).delete()
        Post.objects.all().delete()
        Comment.objects.all().delete()
        Like.objects.all().delete()
        Follow.objects.all().delete()
        Notification.objects.all().delete()

        self.stdout.write(self.style.SUCCESS("Existing data cleared."))

        # Set paths for generated images
        media_root = settings.MEDIA_ROOT
        profile_dir = os.path.join(media_root, 'profile_images')
        post_dir = os.path.join(media_root, 'post_images')
        
        os.makedirs(profile_dir, exist_ok=True)
        os.makedirs(post_dir, exist_ok=True)

        # 1. Generate 15 users
        self.stdout.write(self.style.NOTICE("Creating 15 users..."))
        users = []
        user_specs = [
            ("alice", "Alice Smith", "Traveler & storyteller. Sharing bits of my journey around the globe. ✈️🌍"),
            ("bob", "Bob Miller", "Tech enthusiast. Coffee drinker. Code writer. Keyboard builder. ☕💻"),
            ("charlie", "Charlie Brown", "Food lover. Amateur chef. Trying to cook a new dish every weekend. 🍕🍷"),
            ("david", "David Johnson", "Landscape photographer based in Seattle. Capturing light and shadows. 🏔️📸"),
            ("eve", "Eve Jackson", "UI/UX Designer. Minimalist. Creating clean spaces on the web. ✨🎨"),
            ("frank", "Frank Castillo", "Gym rat. Fitness coach. Motivation and workouts. Keep moving! 🏋️‍♂️💪"),
            ("grace", "Grace Hopper", "Developer. Open source advocate. Passionate about robotics and AI. 🤖🧬"),
            ("helen", "Helen Carter", "Bookworm. Writer. Reviewing independent books. Cozy vibes only. 📚☕"),
            ("ian", "Ian Wright", "Musician. Songwriter. Bedroom pop creator. Check out my link below! 🎸🎤"),
            ("julia", "Julia Roberts", "Plant mom. Urban gardener. Growing tomatoes and basil in a city flat. 🌿🌻"),
            ("kevin", "Kevin Durant", "Sports fan. Running, basketball, and active lifestyle. Let's play. 🏀🏃‍♂️"),
            ("lisa", "Lisa Simpson", "Social activist. Saxophone player. Climate advocate. Be kind. 🎷🌱"),
            ("mike", "Mike Wheeler", "Retro games collector. 80s arcade machine builder. Nostalgia trip. 🕹️⚡"),
            ("nancy", "Nancy Drew", "Mystery novel lover. Cat owner. Searching for clues in everyday life. 🔍🐱"),
            ("oscar", "Oscar Wilde", "Dandy, aesthete, playwright. Living life as a work of art. 🎭🍷")
        ]

        # Function to generate high-fidelity profile avatar
        def create_avatar(username, name, color):
            img = Image.new('RGB', (200, 200), color=color)
            draw = ImageDraw.Draw(img)
            initials = "".join([part[0] for part in name.split() if part])[:2].upper()
            
            # Draw standard circular overlay (make it round by mask)
            # Since simple circles are nice, let's draw some circles
            draw.ellipse([20, 20, 180, 180], outline=(255, 255, 255), width=3)
            # Write initials in middle (approximated position)
            # Note: without custom fonts, text is small, let's draw letters with shapes or default font
            draw.text((85, 90), initials, fill=(255, 255, 255))
            
            filename = f"{username}_profile.png"
            filepath = os.path.join(profile_dir, filename)
            img.save(filepath)
            return f"profile_images/{filename}"

        for idx, (username, name, bio) in enumerate(user_specs):
            color = VIBRANT_COLORS[idx % len(VIBRANT_COLORS)]
            profile_image_path = create_avatar(username, name, color)
            
            user = User.objects.create_user(
                username=username,
                email=f"{username}@example.com",
                password="password123",
                full_name=name,
                bio=bio,
                profile_image=profile_image_path
            )
            users.append(user)

        self.stdout.write(self.style.SUCCESS(f"Created {len(users)} users. Password is: password123"))

        # 2. Create 50 posts
        self.stdout.write(self.style.NOTICE("Generating 50 posts with custom graphics..."))
        post_captions = [
            "Catching the morning sun. What a view! ☀️🌅 #aesthetic #morning",
            "Latest project is finally live! Check the bio. 💻🔥 #code #webdev #ux",
            "Tried making pasta from scratch today. Turned out amazing! 🍝🇮🇹 #chefmode",
            "Missing the mountains today. Can't wait for the next hike. 🏔️🚶‍♂️ #nature #explore",
            "Workspace setup for the day. Keeping it simple. 🖥️✨ #minimalist #work",
            "Early morning run. Best way to start the week. 🏃‍♂️💨 #fitness #healthy",
            "This book is changing my perspective on design. Highly recommend. 📚💡 #design",
            "Writing some fresh tunes today. Guitar feels good. 🎸🎶 #music #indie",
            "My mini balcony garden is blooming. Say hello to my tomatoes! 🍅🌿 #plantparent",
            "Nostalgia overload. Playing some classic arcade games. 🕹️🎮 #retro #gaming",
            "Weekend getaway. Unplugged and relaxed. 🌲🏕️ #camping #outdoors",
            "Nothing beats a good cup of drip coffee on a rainy afternoon. ☕🌧️ #coffeetime",
            "A quick sketch from my lunch break today. 🎨✏️ #art #doodle",
            "Sunset walks in the city. The sky is on fire! 🌇🧡 #urbanphotography",
            "Consistency is key. Gym session checked. 🏋️‍♂️💪 #workout #noexcuses",
            "Exploring local coffee shops. This latte art is gorgeous. ☕️🎨 #latteart",
            "New addition to the bookshelf. Cannot wait to dive in. 📘👓 #reading",
            "Always be curious. Learning some Rust programming this evening. 🦀💻 #rust",
            "Saturday brunch. Waffles and strawberries! 🧇🍓 #weekendvibes",
            "Golden hour lights up the street so beautifully. ✨📷 #streetphotography",
            "Dreaming of the ocean waves. Summer, come back! 🌊🏖️ #wanderlust",
            "Just finished coding the authentication flow. Clean and secure! 🔒🐍 #django",
            "Plant shopping. Couldn't resist this cute little succulent. 🌵💚 #succulent",
            "A clean setup is a clean mind. Organizing my drawers today. 🗃️🌿 #organize",
            "Exploring the old town. History is written on every brick. 🏰🗺️ #travelblog",
            "Late night coding sessions are always the most productive. 🦉💻 #developerlife",
            "Healthy meal prep for the next three days. Fuel your body. 🥗🐔 #healthylifestyle",
            "Chasing waterfalls in Oregon. The mist is refreshing! 💦🌲 #hiker",
            "A little reminder: take breaks and breathe. You're doing great. 🌸💆‍♀️ #mindfulness",
            "Arcade vibes. Retro synthwave playing in the background. 🔊🕹️ #eighties",
            "Baking sourdough bread. The crust is perfect. 🍞🥖 #bakingfun",
            "Shadow play. Finding interesting patterns in daily objects. 🌓👁️ #shadows",
            "Morning tea rituals. Matcha latte to kickstart my brain. 🍵🧠 #matcha",
            "Coding on the train. Remote work has its perks. 🚆💻 #remotework",
            "Cozy corner. Rainy day setup. 🌧️📖🕯️ #hygge #cozyvibes",
            "Exploring architectural curves. Concrete and glass. 🏢📐 #modernism",
            "Fresh ingredients, simple recipe. Cooking brings so much joy. 🍅🧄🧅 #freshfood",
            "Getting lost in the woods. Finding paths that lead nowhere. 🌲👣 #offgrid",
            "Quick workout at home. No gym? No problem. 🏠🤸‍♂️ #homeworkout",
            "Designing a dark mode interface. Black is always sleek. 🖤🖥️ #darktheme",
            "New tunes coming soon. Mixing and mastering are done! 🎧🔊 #newsong",
            "Sunflowers are finally blooming. Yellow makes me so happy! 🌻💛 #gardening",
            "That first sip of espresso. Absolute heaven. ☕️⚡️ #espresso",
            "A quick flight with the drone. The perspective from above is wild! 🚁🗺️ #drone",
            "Reviewing my goals for the rest of the year. Focus. 📈🎯 #productivity",
            "A quiet evening at the museum. Art speaks silent words. 🖼️🏛️ #artgallery",
            "Chili weather is here. Making a big pot of soup. 🍲🍂 #fallcooking",
            "Never stop exploring. Even in your own city. 🌆🧭 #localexplorer",
            "Testing API responses. 200 OK is my favorite phrase. 🟢🐍 #devjokes",
            "Sunday reflections. Thankful for another beautiful week. 🙏🌈 #gratitude"
        ]

        def create_post_image(filename, post_idx, username, bg_color):
            img = Image.new('RGB', (800, 800), color=bg_color)
            draw = ImageDraw.Draw(img)
            
            # Draw visual graphics (stripes / shapes for premium look)
            # Create stylish diagonal blocks
            for i in range(1, 8):
                draw.line([(0, i*120), (800, i*120 - 300)], fill=(bg_color[0]+20, bg_color[1]+20, bg_color[2]+20), width=40)
            
            # Frame and badge in center
            draw.rectangle([100, 100, 700, 700], outline=(255, 255, 255), width=4)
            draw.rectangle([150, 350, 650, 480], fill=(0, 0, 0))
            
            # Simple text
            draw.text((180, 380), f"POST #{post_idx}", fill=(255, 255, 255))
            draw.text((180, 420), f"shared by @{username}", fill=(255, 206, 86))
            
            filepath = os.path.join(post_dir, filename)
            img.save(filepath)
            return f"post_images/{filename}"

        posts = []
        for i in range(1, 51):
            author = random.choice(users)
            caption = post_captions[i-1]
            bg_color = VIBRANT_COLORS[i % len(VIBRANT_COLORS)]
            filename = f"post_{i}.png"
            image_path = create_post_image(filename, i, author.username, bg_color)
            
            post = Post.objects.create(
                user=author,
                image=image_path,
                caption=caption
            )
            posts.append(post)

        self.stdout.write(self.style.SUCCESS(f"Created {len(posts)} posts."))

        # 3. Create random follows (so feed has rich contents)
        self.stdout.write(self.style.NOTICE("Creating random follows..."))
        follows_created = 0
        for user in users:
            # Let each user follow 4 to 8 other random users
            num_to_follow = random.randint(4, 8)
            candidates = [u for u in users if u != user]
            to_follow = random.sample(candidates, num_to_follow)
            for target in to_follow:
                Follow.objects.get_or_create(follower=user, following=target)
                follows_created += 1

        self.stdout.write(self.style.SUCCESS(f"Created {follows_created} followers connections."))

        # 4. Create 100 random comments
        self.stdout.write(self.style.NOTICE("Adding 100 comments..."))
        sample_comments = [
            "This is absolutely stunning! 😍",
            "Great work, really inspiring.",
            "Wow! Where was this taken?",
            "Totally agree with the caption. 💯",
            "Can you share more details about the setup?",
            "Amazing! Keep it up.",
            "This made my day! Thanks for sharing.",
            "Love the colors here.",
            "Super clean work! 🚀",
            "Oh this looks delicious!",
            "I need to read that book too.",
            "Congrats on the launch!",
            "BALCONY GOALS! 🌿💚",
            "So retro, love it.",
            "Which camera did you use?",
            "Matcha looks perfect. 🍵",
            "Incredible view! Wish I was there.",
            "This is pure gold.",
            "Keep coding, Python rules! 🐍",
            "Beautifully captured.",
            "Love this aesthetic so much.",
            "Let's collab!",
            "This is goals.",
            "Perfect sunset.",
            "So cozy! 🕯️☕",
            "Awesome, bookmarking this.",
            "Keep pushing limits!",
            "Simple yet beautiful.",
            "Waffles look yummy! 🍓",
            "Great advice. Breathing in... 🧘‍♀️"
        ]

        comments_created = 0
        for _ in range(100):
            post = random.choice(posts)
            commenter = random.choice(users)
            comment_text = random.choice(sample_comments)
            
            Comment.objects.create(
                post=post,
                user=commenter,
                comment=comment_text
            )
            comments_created += 1

        self.stdout.write(self.style.SUCCESS(f"Created {comments_created} comments."))

        # 5. Create random likes
        self.stdout.write(self.style.NOTICE("Creating random likes..."))
        likes_created = 0
        for post in posts:
            # Each post gets between 3 to 12 likes
            num_likes = random.randint(3, 12)
            likers = random.sample(users, num_likes)
            for liker in likers:
                Like.objects.get_or_create(user=liker, post=post)
                likes_created += 1

        self.stdout.write(self.style.SUCCESS(f"Created {likes_created} likes."))

        # 6. Generate some notifications for each user
        self.stdout.write(self.style.NOTICE("Generating sample notifications..."))
        notifications_created = 0
        
        # Let's add some unread notifications for testing (last 3 comments or likes on user posts)
        for post in posts:
            author = post.user
            # Find likes on this post
            post_likes = Like.objects.filter(post=post).exclude(user=author)
            for l in post_likes[:2]:
                # 30% chance to create a notification
                if random.random() < 0.3:
                    Notification.objects.get_or_create(
                        sender=l.user,
                        receiver=author,
                        notification_type='like',
                        post=post,
                        is_read=False
                    )
                    notifications_created += 1
            
            # Find comments on this post
            post_comments = Comment.objects.filter(post=post).exclude(user=author)
            for c in post_comments[:2]:
                if random.random() < 0.3:
                    Notification.objects.get_or_create(
                        sender=c.user,
                        receiver=author,
                        notification_type='comment',
                        post=post,
                        is_read=False
                    )
                    notifications_created += 1

        # Also add some follow notifications
        for follow in Follow.objects.all()[:20]:
            if random.random() < 0.4:
                Notification.objects.get_or_create(
                    sender=follow.follower,
                    receiver=follow.following,
                    notification_type='follow',
                    is_read=False
                )
                notifications_created += 1

        self.stdout.write(self.style.SUCCESS(f"Created {notifications_created} notifications."))
        self.stdout.write(self.style.SUCCESS("Database seeding completed successfully!"))
