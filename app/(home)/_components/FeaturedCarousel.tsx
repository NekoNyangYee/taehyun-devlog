"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CalendarDays,
  Grid2X2Plus,
  HeartIcon,
  MessageSquareTextIcon,
} from "lucide-react";
import { PostStateWithoutContents } from "@components/types/post";
import { Category } from "@components/types/category";
import { CommentCountRow } from "@components/queries/commentQueries";
import { lowerURL } from "@components/lib/util/lowerURL";
import { ReadingTime } from "@components/components/ReadingTime";
import { formatDate } from "@components/lib/util/dayjs";
import { CategoryLabel } from "@components/components/CategoryLabel";
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@components/components/ui/carousel";

interface FeaturedCarouselProps {
  posts: PostStateWithoutContents[];
  categories: Category[];
  comments: CommentCountRow[];
}

const FEATURED_COUNT = 5;
const AUTO_PLAY_MS = 5000;

export function FeaturedCarousel({
  posts,
  categories,
  comments,
}: FeaturedCarouselProps) {
  const featured = posts.slice(0, FEATURED_COUNT);
  const [api, setApi] = useState<CarouselApi>();
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [snapCount, setSnapCount] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const progressRef = useRef<HTMLSpanElement>(null);
  const elapsedRef = useRef(0);
  const isPaused = isHovered || isFocused || isDragging;

  useEffect(() => {
    if (!api) return;

    const onSelect = () => {
      setSnapCount(api.scrollSnapList().length);
      setSelectedIndex(api.selectedScrollSnap());
      elapsedRef.current = 0;
      if (progressRef.current) progressRef.current.style.transform = "scaleX(0)";
    };
    const onPointerDown = () => setIsDragging(true);
    const onPointerUp = () => setIsDragging(false);

    queueMicrotask(onSelect);
    api.on("select", onSelect);
    api.on("reInit", onSelect);
    api.on("pointerDown", onPointerDown);
    api.on("pointerUp", onPointerUp);
    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
      api.off("pointerDown", onPointerDown);
      api.off("pointerUp", onPointerUp);
    };
  }, [api]);

  useEffect(() => {
    if (!api || snapCount <= 1 || isPaused) return;

    let previousTime = performance.now();
    let frame: number;
    const tick = (now: number) => {
      if (!document.hidden) elapsedRef.current += now - previousTime;
      previousTime = now;
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${Math.min(elapsedRef.current / AUTO_PLAY_MS, 1)})`;
      }
      if (elapsedRef.current >= AUTO_PLAY_MS) {
        elapsedRef.current = 0;
        api.scrollNext();
      }
      frame = requestAnimationFrame(tick);
    };
    const onVisibilityChange = () => { previousTime = performance.now(); };
    document.addEventListener("visibilitychange", onVisibilityChange);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [api, snapCount, isPaused]);

  if (featured.length === 0) return null;

  return (
    <section aria-label="추천 아티클" className="relative w-full">
      <Carousel
        setApi={setApi}
        opts={{ loop: true, align: "start" }}
        className="relative w-full"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocusCapture={(event) => {
          if (event.target.matches(":focus-visible")) setIsFocused(true);
        }}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
        }}
      >
        <div className="relative">
          <CarouselContent className="-ml-3 sm:-ml-5">
            {featured.map((post, index) => {
            const category = categories.find(
              (item) => item.id === post.category_id,
            );
            const categoryName = category?.name || "미분류";
            const categorySlug = lowerURL(category?.name || "uncategorized");
            const postHref = `/articles/${categorySlug}/${post.slug}`;
            const commentCount = comments.filter(
              (comment) => comment.post_id === post.id,
            ).length;

            return (
              <CarouselItem key={post.id} className="basis-full pl-3 sm:basis-1/2 sm:pl-5 lg:basis-full">
                <Link
                  href={postHref}
                  className="group flex flex-col gap-3 pt-4 lg:grid lg:items-center lg:min-h-[27rem] lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.78fr)] lg:gap-12 lg:pb-16 lg:pt-5"
                >
                  <div className="order-2 flex min-w-0 flex-col items-start lg:order-1">
                    <CategoryLabel name={categoryName} />

                    <h1
                      className="mt-2 line-clamp-3 max-w-full break-words text-xl lg:mt-5 lg:max-w-2xl lg:text-[2.75rem] font-bold tracking-[-0.03em] text-gray-950 transition-colors group-hover:text-gray-500 dark:text-white dark:group-hover:text-gray-300"
                      style={{ lineHeight: 1.5 }}
                    >
                      {post.title}
                    </h1>

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm lg:mt-6 lg:gap-x-5 lg:gap-y-2 text-gray-500 dark:text-gray-400">
                      <span className="flex items-center gap-1.5">
                        <CalendarDays size={15} />
                        {formatDate(post.created_at)}
                      </span>
                      <ReadingTime minutes={post.reading_time_minutes} />
                      <span className="flex items-center gap-1.5">
                        <HeartIcon size={15} />
                        {post.like_count ?? 0}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MessageSquareTextIcon size={15} />
                        {commentCount}
                      </span>
                    </div>

                  </div>

                  <div className="relative order-1 aspect-[16/10] w-full overflow-hidden rounded-container bg-gray-100 dark:bg-zinc-900 lg:order-2">
                    {category?.thumbnail ? (
                      <Image
                        src={category.thumbnail}
                        alt={post.title}
                        fill
                        priority={index === 0}
                        quality={75}
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                        sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 40vw"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-gray-400 dark:text-gray-600">
                        <Grid2X2Plus size={40} />
                      </div>
                    )}
                  </div>
                </Link>
              </CarouselItem>
            );
            })}
          </CarouselContent>

          {snapCount > 1 && (
            <div className="mt-5 flex pb-4 items-center gap-2 lg:absolute lg:bottom-6 lg:left-0 lg:z-20 lg:m-0 lg:pb-0">
              <CarouselPrevious
                aria-label="이전 추천 아티클"
                className="static h-9 w-9 translate-x-0 translate-y-0 border-gray-200 bg-white/80 backdrop-blur hover:bg-white dark:border-white/10 dark:bg-zinc-900/80 dark:hover:bg-zinc-800"
              />
              <CarouselNext
                aria-label="다음 추천 아티클"
                className="static h-9 w-9 translate-x-0 translate-y-0 border-gray-200 bg-white/80 backdrop-blur hover:bg-white dark:border-white/10 dark:bg-zinc-900/80 dark:hover:bg-zinc-800"
              />
              <div className="ml-3 flex items-center gap-0" aria-label="추천 아티클 선택">
                {featured.slice(0, snapCount).map((post, index) => (
                  <button
                    key={post.id}
                    type="button"
                    aria-label={`${index + 1}번째 추천 아티클로 이동`}
                    aria-current={selectedIndex === index ? "true" : undefined}
                    onClick={() => {
                      elapsedRef.current = 0;
                      if (progressRef.current) progressRef.current.style.transform = "scaleX(0)";
                      api?.scrollTo(index);
                    }}
                    className="flex h-9 items-center justify-center rounded-full px-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
                  >
                    <span className={`relative block h-2 overflow-hidden rounded-full bg-gray-300 transition-[width] dark:bg-zinc-600 ${selectedIndex === index ? "w-12" : "w-2"}`}>
                      {selectedIndex === index && (
                        <span
                          ref={progressRef}
                          className="absolute inset-0 origin-left rounded-full bg-gray-950 dark:bg-white"
                          style={{ transform: "scaleX(0)" }}
                        />
                      )}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </Carousel>
    </section>
  );
}
